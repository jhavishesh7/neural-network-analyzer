import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useNN } from "@/store/nnStore";

export function SignalPropagation() {
  const { scene } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const signalParticles = useNN((s) => s.signalParticles);
  const activations = useNN((s) => s.activations);
  const layerSizes = useNN((s) => s.layerSizes);

  const geometryRef = useRef<THREE.BufferGeometry | null>(null);
  const materialsRef = useRef<Map<string, THREE.LineBasicMaterial>>(new Map());

  // Build neural layout positions
  const getNeuronPosition = (layer: number, neuron: number) => {
    const layerCount = layerSizes.length;
    const x = (layer - (layerCount - 1) / 2) * 4;
    const maxNeuronsInLayer = Math.max(...layerSizes);
    const y = (neuron - (layerSizes[layer] - 1) / 2) * (8 / layerSizes[layer]);
    return new THREE.Vector3(x, y, 0);
  };

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    // Clear previous children
    groupRef.current.children.length = 0;

    // Render signal particles
    signalParticles.forEach((particle) => {
      const startPos = getNeuronPosition(particle.fromLayer, particle.fromNeuron);
      const endPos = getNeuronPosition(particle.toLayer, particle.toNeuron);

      // Interpolate particle position along connection
      const particlePos = new THREE.Vector3().lerpVectors(
        startPos,
        endPos,
        particle.progress
      );

      // Create sphere for particle
      const geometry = new THREE.SphereGeometry(0.12, 8, 8);
      const color = particle.color.startsWith("hsl")
        ? new THREE.Color(particle.color)
        : new THREE.Color(particle.color);

      const material = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: particle.intensity,
        wireframe: false,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(particlePos);
      mesh.scale.setScalar(particle.intensity * 1.2);

      groupRef.current!.add(mesh);

      // Add glow effect via points
      const pointGeo = new THREE.BufferGeometry();
      const positions = new Float32Array([
        particlePos.x,
        particlePos.y,
        particlePos.z,
      ]);
      pointGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

      const pointMat = new THREE.PointsMaterial({
        size: 0.3 * particle.intensity,
        color,
        sizeAttenuation: true,
      });

      const points = new THREE.Points(pointGeo, pointMat);
      groupRef.current!.add(points);
    });

    // Draw connection lines with glow based on activation
    const layerCount = layerSizes.length;
    for (let l = 0; l < layerCount - 1; l++) {
      const currentLayerSize = layerSizes[l];
      const nextLayerSize = layerSizes[l + 1];

      for (let i = 0; i < currentLayerSize; i++) {
        for (let j = 0; j < nextLayerSize; j++) {
          const startPos = getNeuronPosition(l, i);
          const endPos = getNeuronPosition(l + 1, j);

          // Get activation for coloring
          const act1 = activations[l]?.[i] ?? 0;
          const act2 = activations[l + 1]?.[j] ?? 0;
          const avgActivation = (Math.abs(act1) + Math.abs(act2)) / 2;

          // Determine color based on activation
          let color: THREE.Color;
          if (avgActivation > 0.5) {
            color = new THREE.Color(0x00ffff); // Cyan for high
          } else if (avgActivation > 0.2) {
            color = new THREE.Color(0x4488ff); // Blue for medium
          } else {
            color = new THREE.Color(0x2a2a4a); // Dark blue for low
          }

          const geometry = new THREE.BufferGeometry();
          const positions = new Float32Array([
            startPos.x,
            startPos.y,
            startPos.z,
            endPos.x,
            endPos.y,
            endPos.z,
          ]);
          geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

          const material = new THREE.LineBasicMaterial({
            color,
            linewidth: 2,
            transparent: true,
            opacity: 0.2 + avgActivation * 0.4,
          });

          const line = new THREE.Line(geometry, material);
          groupRef.current!.add(line);
        }
      }
    }
  });

  return <group ref={groupRef} />;
}
