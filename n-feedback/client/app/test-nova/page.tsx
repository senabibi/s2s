"use client";
import { useEffect, useState, useRef } from "react";

export default function Nova2SonicTest() {
    const [status, setStatus] = useState("Waiting for Connection...");
    const [isRecording, setIsRecording] = useState(false);
    const socketRef = useRef<WebSocket | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);

    // 1. Establish WebSocket Connection
    const connectToNova = () => {
        const socket = new WebSocket("ws://localhost:8081");
        socketRef.current = socket;

        socket.onopen = () => setStatus("Connection Successful! Nova is Listening... 🚀");
        socket.onclose = () => setStatus("Connection Closed. Check Python Server.");
        socket.onerror = () => setStatus("Connection Error! (Is Port 8081 Open?)");

        // Play audio received from Nova
        socket.onmessage = async (event) => {
            // We'll process incoming audio packets (binary) here
            console.log("Data received from Nova.");
        };
    };

    // 2. Start Microphone
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioContextRef.current = new AudioContext({ sampleRate: 16000 });
            const source = audioContextRef.current.createMediaStreamSource(stream);

            // Split audio into small packets and send to Python (PCM 16-bit like)
            processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);

            source.connect(processorRef.current);
            processorRef.current.connect(audioContextRef.current.destination);

            processorRef.current.onaudioprocess = (e) => {
                if (socketRef.current?.readyState === WebSocket.OPEN) {
                    const inputData = e.inputBuffer.getChannelData(0);
                    socketRef.current.send(inputData.buffer);
                }
            };

            setIsRecording(true);
            setStatus("Speak, Nova is Listening...");
        } catch (err) {
            console.error("Microphone error:", err);
            setStatus("Microphone Access Denied!");
        }
    };

    const stopRecording = () => {
        setIsRecording(false);
        setStatus("Listening Stopped.");
        processorRef.current?.disconnect();
        audioContextRef.current?.close();
    };

    useEffect(() => {
        connectToNova();
        return () => socketRef.current?.close();
    }, []);

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#0f172a] text-white p-8">
            <h1 className="text-4xl font-bold mb-8 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                AWS Nova 2 Sonic Live Test
            </h1>

            <div className="bg-slate-800 p-10 rounded-3xl shadow-2xl border border-slate-700 flex flex-col items-center">
                <div className={`w-4 h-4 rounded-full mb-4 ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-green-500'}`} />
                <p className="text-xl font-medium mb-8">{status}</p>

                <button
                    onMouseDown={startRecording}
                    onMouseUp={stopRecording}
                    className={`px-10 py-5 rounded-full font-bold text-lg transition-all transform active:scale-95 ${isRecording
                        ? "bg-red-600 shadow-[0_0_20px_rgba(220,38,38,0.5)]"
                        : "bg-blue-600 hover:bg-blue-500"
                        }`}
                >
                    {isRecording ? "Release to Listen" : "Hold to Speak"}
                </button>
            </div>

            <p className="mt-8 text-slate-500 text-sm italic">
                Press and hold the button to talk to Nova
            </p>
        </div>
    );
}