import { useRef, useState } from "react";
import {
  Brain, Play, Rewind, RotateCw, Download, Upload, Sparkles, Plus, Minus,
  Network, Cpu, Activity, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useNN, type Architecture } from "@/store/nnStore";
import { DATASETS } from "@/utils/neuralNet";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { TextInputMode } from "./TextInputMode";

function NumberRow({
  values,
  onChange,
  step = 0.1,
  min = -2,
  max = 2,
  prefix,
}: {
  values: number[];
  onChange: (v: number[]) => void;
  step?: number;
  min?: number;
  max?: number;
  prefix: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {values.map((v, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="mono text-[11px] text-muted-foreground w-6">
            {prefix}
            {i}
          </span>
          <Input
            type="number"
            value={Number.isFinite(v) ? Number(v.toFixed(4)) : 0}
            step={step}
            min={min}
            max={max}
            onChange={(e) => {
              const next = values.slice();
              const n = parseFloat(e.target.value);
              next[i] = Number.isFinite(n) ? n : 0;
              onChange(next);
            }}
            className="h-8 mono text-xs"
          />
        </div>
      ))}
    </div>
  );
}

export function ControlsPanel() {
  const layerSizes = useNN((s) => s.layerSizes);
  const input = useNN((s) => s.input);
  const desiredOutput = useNN((s) => s.desiredOutput);
  const output = useNN((s) => s.output);
  const mode = useNN((s) => s.mode);
  const animating = useNN((s) => s.animating);
  const trainingLoss = useNN((s) => s.trainingLoss);
  const trainingAcc = useNN((s) => s.trainingAccuracy);
  const arch = useNN((s) => s.arch);
  const datasetId = useNN((s) => s.datasetId);
  const isTraining = useNN((s) => s.isTraining);

  const setInput = useNN((s) => s.setInput);
  const setDesiredOutput = useNN((s) => s.setDesiredOutput);
  const setMode = useNN((s) => s.setMode);
  const runForward = useNN((s) => s.runForward);
  const runReverse = useNN((s) => s.runReverse);
  const runFullCycle = useNN((s) => s.runFullCycle);
  const reinitWeights = useNN((s) => s.reinitWeights);
  const setLayerSizes = useNN((s) => s.setLayerSizes);
  const setArch = useNN((s) => s.setArch);
  const setDataset = useNN((s) => s.setDataset);
  const trainEpochs = useNN((s) => s.trainEpochs);
  const exportJSON = useNN((s) => s.exportJSON);
  const importJSON = useNN((s) => s.importJSON);
  const educationLevel = useNN((s) => s.educationLevel);
  const showHints = useNN((s) => s.showHints);
  const setEducationLevel = useNN(
    (s) => s.setEducationLevel as (level: "beginner" | "intermediate" | "advanced") => void
  );

  const fileRef = useRef<HTMLInputElement>(null);
  const [epochs, setEpochs] = useState(300);
  const [lr, setLr] = useState(0.2);

  const updateLayerSize = (l: number, delta: number) => {
    const next = layerSizes.slice();
    next[l] = Math.max(1, Math.min(16, next[l] + delta));
    setLayerSizes(next);
  };
  const addHiddenLayer = () => {
    if (layerSizes.length >= 7) return;
    const next = [...layerSizes];
    next.splice(next.length - 1, 0, 4);
    setLayerSizes(next);
  };
  const removeHiddenLayer = () => {
    if (layerSizes.length <= 2) return;
    const next = [...layerSizes];
    next.splice(next.length - 2, 1);
    setLayerSizes(next);
  };

  const handleExport = () => {
    const json = exportJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "network.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Network exported");
  };

  const handleImport = (file: File) => {
    file.text().then((t) => {
      try {
        importJSON(t);
        toast.success("Network loaded");
      } catch (e) {
        toast.error("Invalid network JSON");
      }
    });
  };

  return (
    <aside className="panel flex h-full w-[360px] flex-col animate-fade-in">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <div className="grid h-9 w-9 place-items-center rounded-md bg-primary/10 text-primary">
          <Brain className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Neural Visualizer</h1>
          <p className="text-[11px] text-muted-foreground mono">interactive AI explainability</p>
        </div>
      </header>

      <ScrollArea className="flex-1">
        <div className="space-y-5 px-4 py-4">
          {/* Mode */}
          <section>
            <Tabs value={mode} onValueChange={(v) => setMode(v as never)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="forward">Forward</TabsTrigger>
                <TabsTrigger value="reverse">Reverse</TabsTrigger>
                <TabsTrigger value="backprop">Backprop</TabsTrigger>
              </TabsList>
            </Tabs>
          </section>

          {/* Architecture preset */}
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">
              Model preset
            </Label>
            <div className="grid grid-cols-4 gap-1.5">
              {([
                { id: "feedforward", label: "FF", icon: Network },
                { id: "rnn", label: "RNN", icon: Activity },
                { id: "transformer", label: "TFM", icon: Zap },
                { id: "cnn", label: "CNN", icon: Cpu },
              ] as const).map((p) => {
                const Icon = p.icon;
                const active = arch === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setArch(p.id as Architecture)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-md border px-2 py-1.5 text-[10px] mono uppercase tracking-wider transition-colors",
                      active
                        ? "border-primary bg-primary/10 text-primary neon-text"
                        : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {p.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Architecture */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                Architecture
              </Label>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={removeHiddenLayer}>
                  <Minus className="h-3.5 w-3.5" />
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={addHiddenLayer}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {layerSizes.map((n, l) => (
                <div
                  key={l}
                  className="flex items-center gap-1 rounded-md border border-border bg-secondary/60 p-1"
                >
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6"
                    onClick={() => updateLayerSize(l, -1)}
                    disabled={n <= 1}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="mono w-6 text-center text-xs">{n}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6"
                    onClick={() => updateLayerSize(l, 1)}
                    disabled={n >= 16}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground mono">
              {layerSizes.join(" → ")} ·{" "}
              {layerSizes.reduce((s, n, i) => s + (i > 0 ? n * (layerSizes[i - 1] + 1) : 0), 0)}{" "}
              params
            </p>
          </section>

          <Separator />

          {/* Input Mode - Numeric or Text */}
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">
              Input Mode
            </Label>
            <TextInputMode />
          </section>

          <Separator />

          {/* Learning hub */}
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">
              Learning hub
            </Label>
            <Accordion type="single" collapsible defaultValue="learning-hub">
              <AccordionItem value="learning-hub" className="rounded-lg border border-border bg-secondary/60">
                <AccordionTrigger className="px-3 py-3 text-sm text-foreground">
                  Learning hub settings
                </AccordionTrigger>
                <AccordionContent className="space-y-3 px-3">
                  <div className="space-y-2">
                    <p className="text-[11px] text-muted-foreground">
                      Select your learning mode and keep the experience clean and stable.
                    </p>
                    {([
                      { id: "beginner", label: "Beginner" },
                      { id: "intermediate", label: "Intermediate" },
                      { id: "advanced", label: "Advanced" },
                    ] as const).map((mode) => (
                      <Button
                        key={mode.id}
                        size="sm"
                        variant={educationLevel === mode.id ? "default" : "outline"}
                        className="w-full justify-start text-xs"
                        onClick={() => setEducationLevel(mode.id)}
                      >
                        {mode.label}
                      </Button>
                    ))}
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    className="w-full text-xs cursor-default"
                    disabled
                  >
                    💡 Hints {showHints ? "ON" : "OFF"}
                  </Button>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>

          <Separator />

          {/* Execution */}
          <section className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={() => void runForward()}
                disabled={animating}
                className="w-full"
              >
                <Play className="mr-2 h-4 w-4" /> Forward
              </Button>
              <Button
                onClick={() => void runFullCycle()}
                disabled={animating}
                variant="secondary"
                className="w-full"
              >
                <Sparkles className="mr-2 h-4 w-4" /> Full cycle
              </Button>
            </div>
            <Button className="w-full" variant="secondary" onClick={runReverse}>
              <Rewind className="mr-2 h-4 w-4" /> Trace influence (output → input)
            </Button>
            <p className="text-[11px] text-muted-foreground">
              Runs the network and shows signal flow, attention, and reverse influence.
            </p>
          </section>

          <Separator />
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">
              Output
            </Label>
            <div className="rounded-md border border-border bg-secondary/40 p-2">
              <div className="grid grid-cols-2 gap-2">
                {output.map((v, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 rounded bg-background/50 px-2 py-1.5">
                    <span className="mono text-[11px] text-muted-foreground">y{i}</span>
                    <span className="mono text-xs neon-text">{v.toFixed(4)}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <Separator />

          {/* Reverse */}
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">
              Desired output (reverse)
            </Label>
            <NumberRow
              values={desiredOutput}
              onChange={setDesiredOutput}
              min={-1}
              max={1}
              step={0.1}
              prefix="d"
            />
            <Button className="w-full" variant="secondary" onClick={runReverse}>
              <Rewind className="mr-2 h-4 w-4" />
              Trace influence (output → input)
            </Button>
            <p className="text-[11px] text-muted-foreground">
              Highlights neurons & paths most responsible for the desired output. Brighter = higher
              contribution.
            </p>
          </section>

          <Separator />

          {/* Training Playground */}
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">
              Training playground
            </Label>
            <div className="grid grid-cols-3 gap-1.5">
              {Object.values(DATASETS).map((d) => (
                <button
                  key={d.id}
                  onClick={() => setDataset(d.id)}
                  className={cn(
                    "rounded-md border px-2 py-1.5 text-[10px] mono uppercase tracking-wider transition-colors",
                    datasetId === d.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {d.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] mono text-muted-foreground">epochs</span>
                <Input
                  type="number"
                  value={epochs}
                  min={10}
                  max={5000}
                  step={50}
                  onChange={(e) => setEpochs(parseInt(e.target.value) || 100)}
                  className="h-8 mono text-xs"
                />
              </div>
              <div>
                <span className="text-[10px] mono text-muted-foreground">learn rate</span>
                <Input
                  type="number"
                  value={lr}
                  step={0.01}
                  min={0.001}
                  max={1}
                  onChange={(e) => setLr(parseFloat(e.target.value) || 0.1)}
                  className="h-8 mono text-xs"
                />
              </div>
            </div>
            <Button
              className="w-full"
              variant="secondary"
              onClick={() => {
                trainEpochs(epochs, lr).then(() =>
                  toast.success(`Trained ${epochs} epochs on ${DATASETS[datasetId]?.name}`)
                );
              }}
              disabled={isTraining}
            >
              <Sparkles className="mr-2 h-4 w-4" />
              {isTraining ? "Training..." : "Train network"}
            </Button>
            {trainingLoss.length > 0 && (
              <div className="rounded-md border border-border bg-secondary/40 p-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] mono text-muted-foreground">loss</span>
                  <span className="text-[11px] mono neon-text">
                    {trainingLoss[trainingLoss.length - 1].toExponential(2)}
                  </span>
                </div>
                <LossSparkline values={trainingLoss} />
                {trainingAcc.length > 0 && (
                  <>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] mono text-muted-foreground">accuracy</span>
                      <span className="text-[11px] mono text-accent">
                        {(trainingAcc[trainingAcc.length - 1] * 100).toFixed(1)}%
                      </span>
                    </div>
                    <LossSparkline values={trainingAcc} color="hsl(var(--accent))" />
                  </>
                )}
              </div>
            )}
          </section>

          <Separator />

          {/* IO */}
          <section className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">
              Network IO
            </Label>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" size="sm" onClick={() => reinitWeights()}>
                <RotateCw className="mr-1 h-3.5 w-3.5" />
                Reset
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="mr-1 h-3.5 w-3.5" />
                Save
              </Button>
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="mr-1 h-3.5 w-3.5" />
                Load
              </Button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImport(f);
                e.target.value = "";
              }}
            />
          </section>
        </div>
      </ScrollArea>

      <footer className="border-t border-border px-4 py-2.5 text-[10px] mono text-muted-foreground">
        cyan = + weight · red = − weight · drag to orbit · scroll to zoom
      </footer>
    </aside>
  );
}

function LossSparkline({ values, color = "hsl(var(--primary))" }: { values: number[]; color?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const w = 280;
  const h = 48;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - ((v - min) / range) * h;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-12 w-full">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
