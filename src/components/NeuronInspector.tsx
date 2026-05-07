import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useNN } from "@/store/nnStore";
import { cn } from "@/lib/utils";
import { X, Info } from "lucide-react";

export function NeuronInspector() {
  const selectedNeuron = useNN((s) => s.selectedNeuron);
  const activations = useNN((s) => s.activations);
  const tokens = useNN((s) => s.tokens);
  const educationLevel = useNN((s) => s.educationLevel);
  const selectNeuron = useNN((s) => s.selectNeuron);

  const neuronInfo = useMemo(() => {
    if (!selectedNeuron) return null;

    const { layer, index } = selectedNeuron;
    const activation = activations[layer]?.[index] ?? 0;

    // Calculate token influence if we have tokens
    let tokenInfluence: [string, number][] = [];
    if (tokens.length > 0) {
      // Simulate token influence distribution
      const totalTokens = tokens.length;
      const baseInfluence = 1 / totalTokens;

      tokenInfluence = tokens
        .map((t) => {
          // Simulate influence based on token index and activation
          const factor =
            Math.sin((t.index + 1) * activation) * 0.3 + baseInfluence;
          return [t.text, Math.max(0, Math.min(1, factor))] as [string, number];
        })
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
    }

    // Determine semantic cluster
    const isHighActivation = activation > 0.7;
    const isLowActivation = activation < 0.3;
    const semanticCluster = isHighActivation
      ? "High-activation cluster"
      : isLowActivation
        ? "Suppression region"
        : "Integration zone";

    return {
      layer,
      index,
      activation: Number(activation.toFixed(4)),
      tokenInfluence,
      semanticCluster,
      confidence: Number((Math.abs(activation) * 100).toFixed(1)),
    };
  }, [selectedNeuron, activations, tokens]);

  if (!neuronInfo) return null;

  return (
    <Card className="absolute bottom-4 right-4 w-80 bg-slate-900/95 border-cyan-500/30 shadow-2xl backdrop-blur-sm z-40">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">
            Neuron Inspector · L{neuronInfo.layer}:N{neuronInfo.index}
          </CardTitle>
          <button
            onClick={() => selectNeuron(null)}
            className="p-1 hover:bg-slate-700 rounded"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 text-xs">
        {/* Activation Meter */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground flex items-center gap-1">
              <Info className="w-3 h-3" />
              Activation
            </span>
            <Badge
              className={cn(
                "font-mono",
                neuronInfo.activation > 0.7
                  ? "bg-cyan-500/20 text-cyan-300"
                  : neuronInfo.activation < -0.7
                    ? "bg-red-500/20 text-red-300"
                    : "bg-amber-500/20 text-amber-300"
              )}
            >
              {neuronInfo.activation.toFixed(3)}
            </Badge>
          </div>
          <div className="w-full h-1 bg-slate-700 rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full transition-all",
                neuronInfo.activation > 0
                  ? "bg-gradient-to-r from-cyan-500 to-blue-500"
                  : "bg-gradient-to-r from-red-500 to-pink-500"
              )}
              style={{
                width: `${Math.abs(neuronInfo.activation) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* Confidence */}
        <div className="space-y-1">
          <span className="text-muted-foreground text-[10px]">Confidence</span>
          <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all"
              style={{ width: `${neuronInfo.confidence}%` }}
            />
          </div>
          <span className="text-[10px] text-muted-foreground mono">
            {neuronInfo.confidence.toFixed(1)}%
          </span>
        </div>

        {/* Semantic Meaning */}
        {educationLevel !== "beginner" && (
          <div className="space-y-1 p-2 bg-slate-800/50 rounded border border-cyan-500/10">
            <span className="text-muted-foreground text-[10px]">
              Learned Pattern
            </span>
            <p className="text-cyan-300 text-xs">{neuronInfo.semanticCluster}</p>
          </div>
        )}

        {/* Token Influence */}
        {neuronInfo.tokenInfluence.length > 0 && (
          <div className="space-y-2">
            <span className="text-muted-foreground text-[10px]">
              Token Influence
            </span>
            <div className="space-y-1">
              {neuronInfo.tokenInfluence.map(([token, influence]) => (
                <div key={token} className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-300">
                    "{token}"
                  </span>
                  <div className="flex items-center gap-1">
                    <div className="w-16 h-1 bg-slate-700 rounded overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-400 to-pink-400"
                        style={{ width: `${influence * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground w-6 text-right">
                      {(influence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Educational Info */}
        {educationLevel === "advanced" && (
          <div className="p-2 bg-slate-800/30 rounded border border-purple-500/20 text-[10px] text-muted-foreground space-y-1">
            <p>
              <strong>Gradient Flow:</strong> Weight updates flowing through this
              neuron depend on layer position and activation magnitude.
            </p>
            <p>
              <strong>Backprop Impact:</strong> This neuron influences{" "}
              {activations.length - (selectedNeuron?.layer ?? 0) - 1} downstream
              layers.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
