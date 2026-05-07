import { Html } from "@react-three/drei";
import { useNetworkLayout } from "@/hooks/useNetworkLayout";
import { useNN } from "@/store/nnStore";

export function LayerLabels() {
  const { positions } = useNetworkLayout();
  const layerSizes = useNN((s) => s.layerSizes);
  return (
    <group>
      {positions.map((layer, l) => {
        const x = layer[0]?.position[0] ?? 0;
        const yTop = (layerSizes[l] * 1.4) / 2 + 0.9;
        const label =
          l === 0 ? "Input" : l === positions.length - 1 ? "Output" : `Hidden ${l}`;
        return (
          <Html key={l} position={[x, yTop, 0]} center distanceFactor={12}>
            <div className="mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              {label} · {layerSizes[l]}
            </div>
          </Html>
        );
      })}
    </group>
  );
}
