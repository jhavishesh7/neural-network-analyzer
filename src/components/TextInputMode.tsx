import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNN } from "@/store/nnStore";
import { cn } from "@/lib/utils";
import { MessageSquare, Zap } from "lucide-react";

export function TextInputMode() {
  const inputMode = useNN((s) => s.inputMode);
  const textInput = useNN((s) => s.textInput);
  const tokens = useNN((s) => s.tokens);
  const numericInput = useNN((s) => s.input);

  const setInputMode = useNN((s) => s.setInputMode);
  const setTextInput = useNN((s) => s.setTextInput);
  const processTextInput = useNN((s) => s.processTextInput);
  const setInput = useNN((s) => s.setInput);

  const [numericValues, setNumericValues] = useState<number[]>(numericInput);

  const handleNumericChange = (index: number, value: number) => {
    const next = [...numericValues];
    next[index] = value;
    setNumericValues(next);
    setInput(next);
  };

  const handleTextSubmit = () => {
    void processTextInput();
  };

  return (
    <div className="w-full space-y-4">
      <Tabs
        value={inputMode}
        onValueChange={(v) => setInputMode(v as "numeric" | "text")}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-2 bg-slate-800/40">
          <TabsTrigger value="numeric" className="gap-2">
            <Zap className="w-3 h-3" />
            Numeric
          </TabsTrigger>
          <TabsTrigger value="text" className="gap-2">
            <MessageSquare className="w-3 h-3" />
            Text
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {inputMode === "numeric" ? (
        <div className="space-y-3">
          <div className="space-y-2">
            {numericValues.map((value, i) => (
              <div key={i} className="flex items-center gap-2">
                <label className="mono text-xs text-muted-foreground w-8">
                  x{i}
                </label>
                <Input
                  type="range"
                  min="-2"
                  max="2"
                  step="0.01"
                  value={value}
                  onChange={(e) => handleNumericChange(i, parseFloat(e.target.value))}
                  className="flex-1 h-6"
                />
                <span className="mono text-xs text-cyan-400 w-12 text-right">
                  {value.toFixed(3)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <Input
              placeholder="Enter text to tokenize and analyze..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  handleTextSubmit();
                }
              }}
              className="pr-10 bg-slate-900/50 border-cyan-500/30 focus:border-cyan-500"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              {textInput.length} chars
            </span>
          </div>

          <Button
            onClick={handleTextSubmit}
            className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500"
          >
            Process & Visualize
          </Button>

          {tokens.length > 0 && (
            <div className="mt-4 p-3 bg-slate-900/40 rounded border border-cyan-500/20">
              <p className="text-xs text-muted-foreground mb-2">Tokens ({tokens.length}):</p>
              <div className="flex flex-wrap gap-1">
                {tokens.map((token) => (
                  <div
                    key={token.id}
                    className="px-2 py-1 rounded text-xs font-mono text-white"
                    style={{
                      backgroundColor: token.color + "30",
                      borderLeft: `2px solid ${token.color}`,
                    }}
                  >
                    {token.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
