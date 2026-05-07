import { Play, Pause, RotateCcw, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useNN } from "@/store/nnStore";
import { cn } from "@/lib/utils";

const PHASES: { id: string; label: string; range: [number, number] }[] = [
  { id: "input", label: "Input", range: [0, 0.05] },
  { id: "hidden", label: "Hidden", range: [0.05, 0.55] },
  { id: "output", label: "Output", range: [0.55, 0.65] },
  { id: "loss", label: "Loss", range: [0.65, 0.7] },
  { id: "backprop", label: "Backprop", range: [0.7, 1] },
];

const SPEEDS = [0.25, 0.5, 1, 2];

export function ThoughtTimeline() {
  const phase = useNN((s) => s.phase);
  const progress = useNN((s) => s.timelineProgress);
  const speed = useNN((s) => s.playbackSpeed);
  const animating = useNN((s) => s.animating);
  const setSpeed = useNN((s) => s.setPlaybackSpeed);
  const setProgress = useNN((s) => s.setTimelineProgress);
  const runFullCycle = useNN((s) => s.runFullCycle);
  const pause = useNN((s) => s.pause);
  const setMode = useNN((s) => s.setMode);
  const arch = useNN((s) => s.arch);

  // Optionally insert "Attention" phase indicator for transformer
  const phases = arch === "transformer"
    ? [
        PHASES[0],
        PHASES[1],
        { id: "attention", label: "Attention", range: [0.45, 0.55] as [number, number] },
        PHASES[2],
        PHASES[3],
        PHASES[4],
      ]
    : PHASES;

  return (
    <div className="panel pointer-events-auto absolute bottom-3 left-3 right-3 z-10 px-4 py-3 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          {animating ? (
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={pause}>
              <Pause className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-primary"
              onClick={() => void runFullCycle()}
            >
              <Play className="h-4 w-4" />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={() => {
              setMode("forward");
              setProgress(0);
            }}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1">
          <div className="relative">
            {/* Phase markers */}
            <div className="absolute inset-x-0 -top-1 flex justify-between text-[9px] mono uppercase tracking-widest text-muted-foreground pointer-events-none">
              {phases.map((p) => (
                <span
                  key={p.id}
                  style={{ left: `${p.range[0] * 100}%`, position: "absolute" }}
                  className={cn(
                    "transition-colors",
                    phase === p.id && "text-primary neon-text"
                  )}
                >
                  {p.label}
                </span>
              ))}
            </div>
            <div className="pt-4">
              <Slider
                value={[progress * 1000]}
                min={0}
                max={1000}
                step={1}
                onValueChange={(v) => setProgress(v[0] / 1000)}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-border bg-secondary/40 px-1.5 py-1">
          <Gauge className="h-3.5 w-3.5 text-muted-foreground" />
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={cn(
                "mono rounded px-1.5 py-0.5 text-[10px] transition-colors",
                speed === s
                  ? "bg-primary/20 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
