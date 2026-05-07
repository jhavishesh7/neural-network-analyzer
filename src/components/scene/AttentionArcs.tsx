import { useMemo } from "react";
import * as THREE from "three";
import { useNN } from "@/store/nnStore";
import { useNetworkLayout } from "@/hooks/useNetworkLayout";

/**
 * Transformer-style attention arcs. Renders curved neon beams between
 * input neurons whose mutual attention weight exceeds a threshold.
 */
export function AttentionArcs() {
  const arch = useNN((s) => s.arch);
  const matrix = useNN((s) => s.attentionMatrix);
  const { positions } = useNetworkLayout();

  const arcs = useMemo(() => {
    if (arch !== "transformer" || !matrix) return [];
    const inputs = positions[0];
    if (!inputs) return [];
    const out: { geom: THREE.BufferGeometry; weight: number; color: THREE.Color }[] = [];
    for (let i = 0; i < inputs.length; i++) {
      for (let j = 0; j < inputs.length; j++) {
        if (i === j) continue;
        const w = matrix[i]?.[j] ?? 0;
        if (w < 0.18) continue;
        const a = new THREE.Vector3(...inputs[i].position);
        const b = new THREE.Vector3(...inputs[j].position);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        // Curve outward in -X (toward camera left of input layer)
        mid.x -= 1.2 + Math.abs(a.y - b.y) * 0.15;
        const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
        const points = curve.getPoints(30);
        const geom = new THREE.BufferGeometry().setFromPoints(points);
        const color = new THREE.Color().setHSL(0.55 + w * 0.15, 0.9, 0.55);
        out.push({ geom, weight: w, color });
      }
    }
    return out;
  }, [matrix, positions, arch]);

  if (arch !== "transformer") return null;

  return (
    <group>
      {arcs.map((arc, i) => (
        <line key={i}>
          <primitive object={arc.geom} attach="geometry" />
          <lineBasicMaterial
            color={arc.color}
            transparent
            opacity={0.25 + arc.weight * 0.7}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </line>
      ))}
    </group>
  );
}
