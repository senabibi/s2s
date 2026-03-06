"use client";

import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

// All 19 meshes mapped to 5 brain regions by Z-range.
// Object_0 (index 0) spans the full brain → used as background scaffold.
const REGION_MESHES: Record<string, number[]> = {
  prefrontal: [7, 8],              // Z 129.8–166.2 (front-most)
  amygdala: [6, 9, 5],             // Z 151.9–179.2 (deep anterior)
  anterior_cingulate: [4, 3, 10],  // Z 172.7–201.3 (midline/middle)
  insula: [11, 12, 13, 2],        // Z 190.9–246.8 (deep middle)
  hippocampus: [14, 15, 16, 17, 18, 1], // Z 219.5–255.9 (posterior)
};

const SCAFFOLD_INDEX = 0; // Object_0 spans Z 130–274, always dim

// Neon colors per region (CSS vars don't work in WebGL)
const REGION_COLORS: Record<string, string> = {
  prefrontal: "#68f0ff",
  amygdala: "#ff4fd8",
  hippocampus: "#8a5bff",
  anterior_cingulate: "#ff8a48",
  insula: "#aa8f2d",
};

const BASE_SIZE = 1.5;
const ACTIVE_SIZE = 2.5;

interface BrainPointCloudProps {
  activeRegion?: string;
}

export default function BrainPointCloud({ activeRegion }: BrainPointCloudProps) {
  const { scene } = useGLTF("/brain/scene.gltf");
  const groupRef = useRef<THREE.Group>(null);

  // Clone scene so we don't mutate the cached original
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  // Compute the model's bounding box center so we can offset it to the origin
  const centerOffset = useMemo(() => {
    clonedScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clonedScene);
    const center = new THREE.Vector3();
    box.getCenter(center);
    return center;
  }, [clonedScene]);

  // Collect all Points objects in traversal order (matches mesh indices 0–18)
  const pointsList = useMemo(() => {
    const list: THREE.Points[] = [];
    clonedScene.traverse((child) => {
      if ((child as THREE.Points).isPoints) {
        list.push(child as THREE.Points);
      }
    });
    return list;
  }, [clonedScene]);

  // One-time: strip VEC4 colors → VEC3 and assign PointsMaterial
  useMemo(() => {
    pointsList.forEach((pts) => {
      const colorAttr = pts.geometry.getAttribute("color");
      if (colorAttr && colorAttr.itemSize === 4) {
        const src = colorAttr.array as Float32Array;
        const count = colorAttr.count;
        const rgb = new Float32Array(count * 3);
        for (let j = 0; j < count; j++) {
          rgb[j * 3] = src[j * 4];
          rgb[j * 3 + 1] = src[j * 4 + 1];
          rgb[j * 3 + 2] = src[j * 4 + 2];
        }
        pts.geometry.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
      }

      pts.material = new THREE.PointsMaterial({
        size: BASE_SIZE,
        sizeAttenuation: false,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        opacity: 0.9,
      });
    });
  }, [pointsList]);

  // Update materials when active region changes
  useEffect(() => {
    const activeIndices = activeRegion
      ? new Set(REGION_MESHES[activeRegion] ?? [])
      : new Set<number>();
    const neonColor = activeRegion
      ? new THREE.Color(REGION_COLORS[activeRegion] ?? "#68f0ff")
      : null;
    const isAnyActive = activeRegion != null;

    pointsList.forEach((pts, i) => {
      const mat = pts.material as THREE.PointsMaterial;

      if (i === SCAFFOLD_INDEX) {
        mat.vertexColors = true;
        mat.color.set(0xffffff);
        mat.opacity = isAnyActive ? 0.08 : 0.15;
        mat.size = BASE_SIZE;
        mat.needsUpdate = true;
        return;
      }

      if (activeIndices.has(i)) {
        mat.vertexColors = false;
        mat.color.copy(neonColor!);
        mat.opacity = 0.95;
        mat.size = ACTIVE_SIZE;
      } else if (isAnyActive) {
        mat.vertexColors = true;
        mat.color.set(0xffffff);
        mat.opacity = 0.25;
        mat.size = BASE_SIZE;
      } else {
        mat.vertexColors = true;
        mat.color.set(0xffffff);
        mat.opacity = 0.9;
        mat.size = BASE_SIZE;
      }
      mat.needsUpdate = true;
    });
  }, [pointsList, activeRegion]);

  // Auto-rotate + pulse active region
  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.15;
    }

    if (activeRegion) {
      const activeIndices = new Set(REGION_MESHES[activeRegion] ?? []);
      const t = performance.now() * 0.003;
      const pulse = ACTIVE_SIZE + Math.sin(t) * 0.8;
      pointsList.forEach((pts, i) => {
        if (activeIndices.has(i)) {
          (pts.material as THREE.PointsMaterial).size = pulse;
        }
      });
    }
  });

  return (
    <group ref={groupRef}>
      {/* Offset the scene so its center sits at the group's origin (rotation pivot) */}
      <group position={[-centerOffset.x, -centerOffset.y, -centerOffset.z]}>
        <primitive object={clonedScene} />
      </group>
    </group>
  );
}

useGLTF.preload("/brain/scene.gltf");
