import asyncio
import websockets
import json
import logging
import warnings
from s2s_session_manager import S2sSessionManager
import argparse
import http.server
import threading
import os
from http import HTTPStatus
from integration.mcp_client import McpLocationClient
from integration.strands_agent import StrandsAgent
from dotenv import load_dotenv
load_dotenv() 
# Configure logging
LOGLEVEL = os.environ.get("LOGLEVEL", "INFO").upper()
logging.basicConfig(level=LOGLEVEL, format="%(asctime)s %(message)s")
logger = logging.getLogger(__name__)

# Suppress warnings
warnings.filterwarnings("ignore")

DEBUG = False

def debug_print(message):
    """Print only if debug mode is enabled"""
    if DEBUG:
        print(message)

MCP_CLIENT = None
STRANDS_AGENT = None

class HealthCheckHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        client_ip = self.client_address[0]
        logger.info(f"Health check request received from {client_ip} for path: {self.path}")

        if self.path == "/health" or self.path == "/":
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            response = json.dumps({"status": "healthy"})
            self.wfile.write(response.encode("utf-8"))
        else:
            self.send_response(HTTPStatus.NOT_FOUND)
            self.end_headers()

    def log_message(self, format, *args):
        pass

def start_health_check_server(health_host, health_port):
    try:
        httpd = http.server.HTTPServer((health_host, health_port), HealthCheckHandler)
        httpd.timeout = 5
        logger.info(f"Starting health check server on {health_host}:{health_port}")
        thread = threading.Thread(target=httpd.serve_forever)
        thread.daemon = True
        thread.start()
    except Exception as e:
        logger.error(f"Failed to start health check server: {e}")

async def websocket_handler(websocket):
    aws_region = os.getenv("AWS_DEFAULT_REGION", "us-east-1")
    stream_manager = None
    forward_task = None
    
    try:
        async for message in websocket:
            try:
                # 1. Ses verisi (Binary) kontrolü
                if isinstance(message, bytes):
                    if stream_manager and stream_manager.is_active:
                        import base64
                        audio_b64 = base64.b64encode(message).decode('utf-8')
                        stream_manager.add_audio_chunk(
                            stream_manager.prompt_name or "default", 
                            stream_manager.audio_content_name or "audio", 
                            audio_b64
                        )
                    continue

                # 2. JSON mesajı kontrolü
                data = json.loads(message)
                if 'body' in data:
                    data = json.loads(data["body"])
                
                if 'event' in data:
                    event_type = list(data['event'].keys())[0]
                    
                    if event_type == 'sessionStart':
                        if stream_manager:
                            await stream_manager.close()
                        if forward_task and not forward_task.done():
                            forward_task.cancel()

                        stream_manager = S2sSessionManager(model_id='amazon.nova-sonic-v1:0', region=aws_region, mcp_client=MCP_CLIENT, strands_agent=STRANDS_AGENT)
                        await stream_manager.initialize_stream()
                        forward_task = asyncio.create_task(forward_responses(websocket, stream_manager))

                    elif event_type == 'sessionEnd':
                        if stream_manager:
                            await stream_manager.close()
                            stream_manager = None
                        if forward_task and not forward_task.done():
                            forward_task.cancel()

                    if stream_manager and stream_manager.is_active:
                        if event_type == 'promptStart':
                            stream_manager.prompt_name = data['event']['promptStart']['promptName']
                        elif event_type == 'contentStart' and data['event']['contentStart'].get('type') == 'AUDIO':
                            stream_manager.audio_content_name = data['event']['contentStart']['contentName']
                        
                        await stream_manager.send_raw_event(data)

            except Exception as e:
                print(f"Error processing message: {e}")

    except websockets.exceptions.ConnectionClosed:
        print("WebSocket connection closed")
    finally:
        if stream_manager:
            await stream_manager.close()
        if forward_task and not forward_task.done():
            forward_task.cancel()

async def forward_responses(websocket, stream_manager):
    try:
        while True:
            response = await stream_manager.output_queue.get()
            try:
                event = json.dumps(response)
                await websocket.send(event)
            except websockets.exceptions.ConnectionClosed:
                break
    except asyncio.CancelledError:
        pass
    except Exception as e:
        print(f"Error forwarding responses: {e}")

async def main(host, port, health_port, enable_mcp=False, enable_strands_agent=False):
    if health_port:
        start_health_check_server(host, health_port)
    
    if enable_mcp:
        try:
            global MCP_CLIENT
            MCP_CLIENT = McpLocationClient()
            await MCP_CLIENT.connect_to_server()
        except Exception as ex:
            print("Failed to start MCP client", ex)
    
    if enable_strands_agent:
        try:
            global STRANDS_AGENT
            STRANDS_AGENT = StrandsAgent()
        except Exception as ex:
            print("Failed to start Strands agent", ex)

    async with websockets.serve(websocket_handler, host, port):
        print(f"WebSocket server started at host:{host}, port:{port}")
        await asyncio.Future()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description='Nova S2S WebSocket Server')
    parser.add_argument('--agent', type=str, help='Agent integration "mcp" or "strands".')
    parser.add_argument('--debug', action='store_true', help='Enable debug mode')
    args = parser.parse_args()

    host = str(os.getenv("HOST", "localhost"))
    port = int(os.getenv("WS_PORT", "8081"))
    health_port = int(os.getenv("HEALTH_PORT")) if os.getenv("HEALTH_PORT") else None

    aws_key_id = os.getenv("AWS_ACCESS_KEY_ID")
    aws_secret = os.getenv("AWS_SECRET_ACCESS_KEY")

    if not aws_key_id or not aws_secret:
        print("AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY are required.")
    else:
        try:
            asyncio.run(main(host, port, health_port, args.agent == "mcp", args.agent == "strands"))
        except KeyboardInterrupt:
            print("Server stopped")