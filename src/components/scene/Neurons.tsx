import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useNN } from "@/store/nnStore";
import { useNetworkLayout } from "@/hooks/useNetworkLayout";

/**
 * Renders all neurons. Uses individual meshes (max ~80 neurons in typical
 * configs) for easy per-neuron interaction; performance is fine and we keep
 * pointer events trivial.
 */
export function Neurons() {
  const { positions } = useNetworkLayout();
  const activations = useNN((s) => s.activations);
  const influence = useNN((s) => s.influence);
  const mode = useNN((s) => s.mode);
  const animationProgress = useNN((s) => s.animationProgress);
  const gradients = useNN((s) => s.gradients);
  const selected = useNN((s) => s.selectedNeuron);
  const hovered = useNN((s) => s.hoveredNeuron);
  const selectNeuron = useNN((s) => s.selectNeuron);
  const hoverNeuron = useNN((s) => s.hoverNeuron);

  const meshes = useRef<Record<string, THREE.Mesh>>({});

  useFrame(() => {
    for (const layer of positions) {
      for (const n of layer) {
        const key = `${n.layer}-${n.index}`;
        const mesh = meshes.current[key];
        if (!mesh) continue;
        const mat = mesh.material as THREE.MeshStandardMaterial;

        const act = activations[n.layer]?.[n.index] ?? 0;
        const actNorm = Math.min(1, Math.abs(act));

        // Forward animation gating: dim layers we haven't reached
        let layerVisibility = 1;
        if (mode === "forward") {
          const d = animationProgress - n.layer;
          layerVisibility = d <= 0 ? 0.18 : d >= 1 ? 1 : 0.18 + d * 0.82;
        }

        let intensity = actNorm * layerVisibility;
        let color = new THREE.Color("#22d3ee"); // cyan-ish

        if (mode === "reverse" && influence) {
          const inf = influence[n.layer]?.[n.index] ?? 0;
          intensity = 0.15 + inf * 1.4;
          color = new THREE.Color().setHSL(0.78, 0.85, 0.45 + inf * 0.25);
        } else if (mode === "backprop" && gradients && n.layer > 0) {
          // Show neuron deltas (per-neuron gradient magnitudes)
          const d = gradients.deltas[n.layer - 1]?.[n.index] ?? 0;
          const dn = Math.min(1, Math.abs(d) * 6);
          intensity = 0.2 + dn * 1.6;
          color = new THREE.Color("#fb7185");
        } else if (act < 0) {
          color = new THREE.Color("#f87171");
        }

        const isSelected =
          selected && selected.layer === n.layer && selected.index === n.index;
        const isHovered =
          hovered && hovered.layer === n.layer && hovered.index === n.index;
        if (isSelected) {
          color = new THREE.Color("#fde047");
          intensity = Math.max(intensity, 1.2);
        } else if (isHovered) {
          intensity = Math.max(intensity, 0.7);
        }

        mat.color.copy(color);
        mat.emissive.copy(color);
        mat.emissiveIntensity = intensity * 1.6;
        const targetScale = 0.32 + actNorm * 0.18 + (isSelected ? 0.15 : 0);
        mesh.scale.lerp(
          new THREE.Vector3(targetScale, targetScale, targetScale),
          0.2
        );
      }
    }
  });

  const geom = useMemo(() => new THREE.SphereGeometry(1, 28, 28), []);

  return (
    <group>
      {positions.flat().map((n) => {
        const key = `${n.layer}-${n.index}`;
        return (
          <mesh
            key={key}
            ref={(m) => {
              if (m) meshes.current[key] = m;
            }}
            geometry={geom}
            position={n.position}
            castShadow
            receiveShadow
            onPointerOver={(e) => {
              e.stopPropagation();
              hoverNeuron({ layer: n.layer, index: n.index });
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              hoverNeuron(null);
              document.body.style.cursor = "auto";
            }}
            onClick={(e) => {
              e.stopPropagation();
              const cur = useNN.getState().selectedNeuron;
              if (cur && cur.layer === n.layer && cur.index === n.index) {
                selectNeuron(null);
              } else {
                selectNeuron({ layer: n.layer, index: n.index });
              }
            }}
          >
            <meshStandardMaterial
              color="#22d3ee"
              emissive="#22d3ee"
              emissiveIntensity={1}
              roughness={0.35}
              metalness={0.2}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}
