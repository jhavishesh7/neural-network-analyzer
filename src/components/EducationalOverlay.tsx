import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNN } from "@/store/nnStore";
import { cn } from "@/lib/utils";
import { BookOpen, Lightbulb, Zap } from "lucide-react";

const EDUCATION_MODES = [
  {
    id: "beginner",
    name: "Beginner",
    icon: BookOpen,
    description: "Intuitive concepts, visual-first learning",
    features: ["Simple explanations", "Step-by-step guidance", "Visual analogies"],
  },
  {
    id: "intermediate",
    name: "Intermediate",
    icon: Lightbulb,
    description: "Balanced technical depth",
    features: ["Weights & biases", "Activation functions", "Signal flow"],
  },
  {
    id: "advanced",
    name: "Advanced",
    icon: Zap,
    description: "Full mathematical rigor",
    features: ["Gradients & calculus", "Matrix operations", "Tensor shapes"],
  },
];

export function EducationalOverlay() {
  const educationLevel = useNN((s) => s.educationLevel);
  const showHints = useNN((s) => s.showHints);
  const setEducationLevel = useNN(
    (s) => s.setEducationLevel as (level: "beginner" | "intermediate" | "advanced") => void
  );

  const currentMode = EDUCATION_MODES.find((m) => m.id === educationLevel);

  return (
    <div className="fixed top-4 right-4 z-50">
      <Card className="bg-slate-900/90 border-cyan-500/30 backdrop-blur-sm shadow-xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs flex items-center gap-2">
            <Zap className="w-3 h-3" />
            Learning Mode
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Current Mode Display */}
          {currentMode && (
            <div className="p-2 bg-slate-800/40 rounded border border-cyan-500/20 space-y-1">
              <div className="flex items-center gap-2">
                <currentMode.icon className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-semibold text-cyan-300">
                  {currentMode.name}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {currentMode.description}
              </p>
              <div className="flex flex-wrap gap-1 mt-2">
                {currentMode.features.map((f) => (
                  <span
                    key={f}
                    className="inline-block px-2 py-0.5 text-[10px] bg-cyan-500/10 text-cyan-300 rounded"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Mode Selector */}
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground mb-2">Switch Mode:</p>
            {EDUCATION_MODES.map((mode) => (
              <Button
                key={mode.id}
                variant={educationLevel === mode.id ? "default" : "outline"}
                size="sm"
                className={cn(
                  "w-full justify-start gap-2 text-xs h-8",
                  educationLevel === mode.id
                    ? "bg-cyan-600 hover:bg-cyan-700 text-white"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-300"
                )}
                onClick={() =>
                  setEducationLevel(mode.id as "beginner" | "intermediate" | "advanced")
                }
              >
                <mode.icon className="w-3 h-3" />
                {mode.name}
              </Button>
            ))}
          </div>

          {/* Hints Toggle */}
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "w-full text-xs h-7",
              showHints
                ? "bg-amber-500/20 text-amber-300 hover:bg-amber-500/30"
                : "bg-slate-800 text-muted-foreground hover:bg-slate-700"
            )}
            onClick={() => {
              // Toggle hints would be added to store
            }}
          >
            💡 Hints {showHints ? "ON" : "OFF"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
