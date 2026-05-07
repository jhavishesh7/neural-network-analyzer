import { useMemo } from "react";
import * as THREE from "three";
import { useNN } from "@/store/nnStore";
import { useNetworkLayout } from "@/hooks/useNetworkLayout";

/**
 * RNN recurrent loops: draws self-loops on hidden neurons indicating
 * memory feedback at each timestep.
 */
export function RecurrentLoops() {
  const arch = useNN((s) => s.arch);
  const { positions } = useNetworkLayout();

  const loops = useMemo(() => {
    if (arch !== "rnn") return [];
    const hidden = positions[1] ?? [];
    return hidden.map((n) => {
      const center = new THREE.Vector3(...n.position);
      const r = 0.55;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const t = (i / 48) * Math.PI * 2;
        pts.push(
          new THREE.Vector3(
            center.x + Math.cos(t) * r * 0.4,
            center.y + Math.sin(t) * r,
            center.z + Math.sin(t) * r * 0.4
          )
        );
      }
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      return { geom, key: `${n.layer}-${n.index}` };
    });
  }, [positions, arch]);

  if (arch !== "rnn") return null;

  return (
    <group>
      {loops.map((l) => (
        <line key={l.key}>
          <primitive object={l.geom} attach="geometry" />
          <lineBasicMaterial
            color="#a855f7"
            transparent
            opacity={0.55}
            toneMapped={false}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </line>
      ))}
    </group>
  );
}
