import { ControlsPanel } from "@/components/ControlsPanel";
import { NetworkScene } from "@/components/scene/NetworkScene";
import { LilGuiPanel } from "@/components/LilGuiPanel";
import { ThoughtTimeline } from "@/components/ThoughtTimeline";
import { NeuronInspector } from "@/components/NeuronInspector";
import { useNN } from "@/store/nnStore";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useEffect } from "react";

const Index = () => {
  const arch = useNN((s) => s.arch);
  const phase = useNN((s) => s.phase);
  const tokens = useNN((s) => s.tokens);
  const selectedNeuron = useNN((s) => s.selectedNeuron);
  const showSidebar = useNN((s) => s.showSidebar);
  const toggleSidebar = useNN((s) => s.toggleSidebar);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "b") {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  return (
    <main className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Sidebar Container */}
      <div 
        className={cn(
          "transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] overflow-hidden flex-shrink-0 border-r border-border/50 bg-card/30 backdrop-blur-sm",
          showSidebar ? "w-[380px] opacity-100" : "w-0 opacity-0 border-none"
        )}
      >
        <div className="w-[380px] h-full p-3">
          <ControlsPanel />
        </div>
      </div>
      
      {/* Main Content Area */}
      <div className="relative flex-1 p-3 transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]">
        {/* Toggle Sidebar Button - Positioned floating on the edge */}
        <Button
          variant="secondary"
          size="icon"
          className={cn(
            "absolute top-1/2 z-50 h-10 w-10 -translate-y-1/2 rounded-full border border-border bg-background/80 backdrop-blur-md shadow-neon transition-all duration-500 hover:scale-110",
            showSidebar ? "-left-5" : "left-4"
          )}
          onClick={toggleSidebar}
        >
          {showSidebar ? <PanelLeftClose className="h-5 w-5" /> : <PanelLeftOpen className="h-5 w-5" />}
        </Button>

        <div className="panel relative h-full w-full overflow-hidden flex flex-col bg-background/20 backdrop-blur-sm">
          <div className="relative flex-1 min-h-0">
            <NetworkScene />
            
            <LilGuiPanel />
            
            {/* Header Info */}
            <div className="pointer-events-none absolute left-8 top-8 z-10">
              <div className="flex items-center gap-4">
                <div className="h-px w-12 bg-primary/40" />
                <h2 className="text-[10px] uppercase tracking-[0.5em] text-muted-foreground/80 mono">
                  Neural Lens · Visualizer v1.2 · {arch}
                  {tokens.length > 0 && ` · ${tokens.length} tokens`}
                </h2>
              </div>
              <h1 className="mt-3 text-4xl font-bold tracking-tighter">
                Neural<span className="text-primary neon-text"> Reasoning</span>
              </h1>
              <div className="mt-3 flex items-center gap-3">
                <div className={cn(
                  "h-2 w-2 rounded-full shadow-[0_0_12px_rgba(34,211,238,0.5)] transition-colors duration-500",
                  phase === "idle" ? "bg-muted" : "bg-primary animate-pulse"
                )} />
                <p className="text-[10px] mono uppercase tracking-widest text-accent/90 bg-accent/5 px-2.5 py-1 rounded-full border border-accent/20 backdrop-blur-md">
                  status: <span className="text-foreground">{phase}</span>
                </p>
              </div>
            </div>

            {/* Neuron Inspector Overlay */}
            {selectedNeuron && (
              <div className="absolute right-6 bottom-24 z-40 animate-fade-in">
                <NeuronInspector />
              </div>
            )}
          </div>

          {/* Bottom Controls Area */}
          <div className="relative h-24 border-t border-border/40 bg-black/40 backdrop-blur-xl px-8 flex items-center">
            <ThoughtTimeline />
          </div>
        </div>
      </div>
    </main>
  );
};

export default Index;
