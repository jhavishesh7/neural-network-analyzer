import { useMemo } from "react";
import { useNN } from "@/store/nnStore";

export interface NeuronPosition {
  layer: number;
  index: number;
  position: [number, number, number];
}

/** Computes positions for all neurons given current network shape. */
export function useNetworkLayout() {
  const layerSizes = useNN((s) => s.layerSizes);

  return useMemo(() => {
    const layerSpacing = 4;
    const neuronSpacing = 1.4;
    const totalLayers = layerSizes.length;
    const xOffset = ((totalLayers - 1) * layerSpacing) / 2;

    const positions: NeuronPosition[][] = layerSizes.map((count, l) => {
      const yOffset = ((count - 1) * neuronSpacing) / 2;
      // Tiny z stagger by layer for depth clarity
      const z = (l - (totalLayers - 1) / 2) * 0.15;
      return new Array(count).fill(0).map((_, i) => ({
        layer: l,
        index: i,
        position: [
          l * layerSpacing - xOffset,
          i * neuronSpacing - yOffset,
          z,
        ] as [number, number, number],
      }));
    });

    return { positions, layerSpacing, neuronSpacing };
  }, [layerSizes]);
}
