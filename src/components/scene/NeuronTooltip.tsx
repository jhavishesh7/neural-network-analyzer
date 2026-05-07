import { Html } from "@react-three/drei";
import { useNN } from "@/store/nnStore";
import { useNetworkLayout } from "@/hooks/useNetworkLayout";

/** Floating tooltip shown over hovered neuron. */
export function NeuronTooltip() {
  const hovered = useNN((s) => s.hoveredNeuron);
  const activations = useNN((s) => s.activations);
  const net = useNN((s) => s.net);
  const influence = useNN((s) => s.influence);
  const mode = useNN((s) => s.mode);
  const gradients = useNN((s) => s.gradients);
  const { positions } = useNetworkLayout();

  if (!hovered) return null;
  const pos = positions[hovered.layer]?.[hovered.index]?.position;
  if (!pos) return null;

  const act = activations[hovered.layer]?.[hovered.index] ?? 0;
  const bias =
    hovered.layer > 0 ? net.biases[hovered.layer - 1]?.[hovered.index] ?? 0 : null;
  const inf = influence?.[hovered.layer]?.[hovered.index];

  // Largest incoming weight magnitude as a simple "weight influence" indicator
  let topWeight = 0;
  if (hovered.layer > 0) {
    const row = net.weights[hovered.layer - 1]?.[hovered.index];
    if (row) for (const w of row) if (Math.abs(w) > Math.abs(topWeight)) topWeight = w;
  }

  return (
    <Html position={pos} distanceFactor={10} zIndexRange={[100, 0]}>
      <div className="pointer-events-none -translate-x-1/2 -translate-y-[140%] whitespace-nowrap rounded-md border border-border bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-lg backdrop-blur mono">
        <div className="font-semibold neon-text">
          L{hovered.layer} · N{hovered.index}
        </div>
        <div>activation: {act.toFixed(4)}</div>
        {bias !== null && <div>bias: {bias.toFixed(4)}</div>}
        {hovered.layer > 0 && (
          <div>top weight in: {topWeight.toFixed(4)}</div>
        )}
        {mode === "reverse" && inf !== undefined && (
          <div className="text-accent">contribution: {(inf * 100).toFixed(1)}%</div>
        )}
        {mode === "backprop" && gradients && hovered.layer > 0 && (
          <div className="text-destructive">
            δ: {(gradients.deltas[hovered.layer - 1]?.[hovered.index] ?? 0).toFixed(4)}
          </div>
        )}
      </div>
    </Html>
  );
}
