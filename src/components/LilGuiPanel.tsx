import { useEffect, useRef } from "react";
import GUI from "lil-gui";
import { useNN } from "@/store/nnStore";

/**
 * lil-gui floating panel — kept compact and complementary to the main panel.
 * Provides quick toggles for activation, layer count, and animation.
 */
export function LilGuiPanel() {
  const containerRef = useRef<HTMLDivElement>(null);
  const guiRef = useRef<GUI | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const gui = new GUI({ container: containerRef.current, title: "Quick Controls", width: 240 });
    guiRef.current = gui;

    const state = useNN.getState();
    const params = {
      activation: state.activation,
      outputActivation: state.outputActivation,
      hiddenLayers: state.layerSizes.length - 2,
      hiddenSize: Math.round(
        state.layerSizes.slice(1, -1).reduce((s, n) => s + n, 0) /
          Math.max(1, state.layerSizes.length - 2)
      ) || 4,
      pulses: state.showPulses,
      reinit: () => useNN.getState().reinitWeights(),
      runForward: () => useNN.getState().runForward(),
      runReverse: () => useNN.getState().runReverse(),
    };

    gui
      .add(params, "activation", ["relu", "sigmoid", "tanh", "linear"])
      .name("Activation")
      .onChange((v: string) => useNN.getState().setActivation(v as never));
    gui
      .add(params, "outputActivation", ["relu", "sigmoid", "tanh", "linear"])
      .name("Output Act.")
      .onChange((v: string) => useNN.getState().setOutputActivation(v as never));

    gui
      .add(params, "hiddenLayers", 1, 5, 1)
      .name("Hidden layers")
      .onFinishChange((n: number) => {
        const s = useNN.getState();
        const inSize = s.layerSizes[0];
        const outSize = s.layerSizes[s.layerSizes.length - 1];
        const hidden = new Array(n).fill(params.hiddenSize);
        useNN.getState().setLayerSizes([inSize, ...hidden, outSize]);
      });
    gui
      .add(params, "hiddenSize", 1, 12, 1)
      .name("Neurons / hidden")
      .onFinishChange((n: number) => {
        const s = useNN.getState();
        const inSize = s.layerSizes[0];
        const outSize = s.layerSizes[s.layerSizes.length - 1];
        const hiddenCount = Math.max(1, s.layerSizes.length - 2);
        const hidden = new Array(hiddenCount).fill(n);
        useNN.getState().setLayerSizes([inSize, ...hidden, outSize]);
      });

    gui.add(params, "pulses").name("Show pulses").onChange(() => useNN.getState().togglePulses());
    gui.add(params, "reinit").name("↻ Reinit weights");
    gui.add(params, "runForward").name("▶ Forward pass");
    gui.add(params, "runReverse").name("◀ Reverse trace");

    return () => {
      gui.destroy();
      guiRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="pointer-events-auto absolute right-4 top-4 z-20 [&_.lil-gui]:!bg-card/90 [&_.lil-gui]:!border [&_.lil-gui]:!border-border [&_.lil-gui]:!rounded-lg [&_.lil-gui]:!shadow-xl [&_.lil-gui_.title]:!bg-secondary"
    />
  );
}
