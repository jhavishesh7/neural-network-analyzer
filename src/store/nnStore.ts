import { create } from "zustand";
import {
  NeuralNetwork,
  type ActivationName,
  type SerializedNetwork,
  type TrainStepResult,
  DATASETS,
  XOR_DATA,
} from "@/utils/neuralNet";
import type { Token } from "@/engine/embeddingEngine";
import type { SignalParticle } from "@/engine/propagationEngine";

export type Mode = "forward" | "reverse" | "backprop";
export type Architecture = "feedforward" | "rnn" | "transformer" | "cnn";
export type Phase =
  | "idle"
  | "input"
  | "tokenization"
  | "embedding"
  | "hidden"
  | "attention"
  | "output"
  | "loss"
  | "backprop";
export type InputMode = "numeric" | "text";
export type EducationLevel = "beginner" | "intermediate" | "advanced";

interface NNState {
  net: NeuralNetwork;
  layerSizes: number[];
  activation: ActivationName;
  outputActivation: ActivationName;
  arch: Architecture;
  input: number[];
  desiredOutput: number[];
  output: number[];
  activations: number[][];
  influence: number[][] | null;
  edgeContribution: number[][][] | null;

  // Backprop / gradient capture
  gradients: TrainStepResult | null;
  gradMaxAbs: number;

  // Timeline
  mode: Mode;
  phase: Phase;
  timelineProgress: number; // 0..1 across full cycle
  playbackSpeed: number; // 0.25..2
  playing: boolean;

  // Animation gating (kept for compat)
  animating: boolean;
  animationProgress: number;
  showPulses: boolean;

  // Selection
  selectedNeuron: { layer: number; index: number } | null;
  hoveredNeuron: { layer: number; index: number } | null;

  // Training
  trainingLoss: number[];
  trainingAccuracy: number[];
  datasetId: string;
  isTraining: boolean;

  // Architecture-specific simulated data
  attentionMatrix: number[][] | null; // for transformer
  recurrentTrail: number[][] | null; // for rnn

  // === NEW: TEXT INPUT & TOKENIZATION ===
  inputMode: InputMode;
  textInput: string;
  tokens: Token[];
  tokenizationProgress: number; // 0-1 animation
  
  // === NEW: EMBEDDING VISUALIZATION ===
  showEmbeddings: boolean;
  embeddingDimension: number;
  tokenAttentionMatrix: number[][] | null; // attention between tokens
  
  // === NEW: SIGNAL PROPAGATION ===
  signalParticles: SignalParticle[];
  
  // === NEW: NEURON METADATA ===
  neuronMetadata: Map<string, {
    semanticMeaning?: string;
    confidence: number;
    tokenInfluence: Map<string, number>;
    learningRate?: number;
  }>;
  
  // === NEW: EXPLANATION PANEL ===
  showExplanation: boolean;
  explainedNeuron: { layer: number; index: number } | null;
  
  // === NEW: EDUCATIONAL SYSTEM ===
  educationLevel: EducationLevel;
  showMathOverlay: boolean;
  showHints: boolean;
  tutorialStep: number;
  
  // === NEW: CAMERA CONTROL ===
  cameraAutoFocus: boolean;
  cameraFocusNeuron: { layer: number; index: number } | null;
  
  // === NEW: ATMOSPHERE ===
  atmosphereIntensity: number; // 0-1, driven by activity
  
  // === NEW: TRAINING PLAYGROUND ===
  miniDataset: Array<{ x: number[]; y: number[] }>;
  trainingEpochCount: number;
  trainingCurrentEpoch: number;
  modelConfidence: number;
  showSidebar: boolean;

  // actions
  setLayerSizes: (sizes: number[]) => void;
  setActivation: (a: ActivationName) => void;
  setOutputActivation: (a: ActivationName) => void;
  setArch: (a: Architecture) => void;
  setInput: (input: number[]) => void;
  setDesiredOutput: (out: number[]) => void;
  setMode: (m: Mode) => void;
  togglePulses: () => void;
  selectNeuron: (n: { layer: number; index: number } | null) => void;
  hoverNeuron: (n: { layer: number; index: number } | null) => void;
  setPlaybackSpeed: (s: number) => void;
  setTimelineProgress: (p: number) => void;
  setPhase: (p: Phase) => void;

  // NEW ACTIONS
  setInputMode: (mode: InputMode) => void;
  setTextInput: (text: string) => void;
  processTextInput: () => Promise<void>;
  setEducationLevel: (level: EducationLevel) => void;
  toggleExplanation: (neuron: { layer: number; index: number } | null) => void;
  toggleEmbeddingView: () => void;
  setMathOverlay: (show: boolean) => void;
  setCameraAutoFocus: (enabled: boolean) => void;
  setAtmosphereIntensity: (intensity: number) => void;
  addSignalParticle: (p: SignalParticle) => void;
  clearSignals: () => void;
  setMiniDataset: (data: Array<{ x: number[]; y: number[] }>) => void;
  
  runForward: () => Promise<void>;
  runReverse: () => void;
  runFullCycle: () => Promise<void>;
  pause: () => void;
  resume: () => void;

  reinitWeights: (seed?: number) => void;
  loadXorAndTrain: () => void;
  setDataset: (id: string) => void;
  trainEpochs: (epochs: number, lr: number) => Promise<void>;

  exportJSON: () => string;
  importJSON: (json: string) => void;
  toggleSidebar: () => void;
}

const initialLayerSizes = [2, 5, 5, 2];
const initialNet = new NeuralNetwork({
  layerSizes: initialLayerSizes,
  activation: "tanh",
  outputActivation: "sigmoid",
  seed: 7,
});
initialNet.forward([0.5, -0.3]);

function computeGradMaxAbs(g: TrainStepResult | null): number {
  if (!g) return 1;
  let m = 1e-6;
  for (const layer of g.gradW)
    for (const row of layer)
      for (const v of row) if (Math.abs(v) > m) m = Math.abs(v);
  return m;
}

// Simulated attention matrix: softmax over similarity of input dims
function buildAttentionMatrix(input: number[]): number[][] {
  const n = input.length;
  const raw: number[][] = [];
  for (let i = 0; i < n; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) {
      const sim = 1 - Math.abs(input[i] - input[j]) * 0.5;
      row.push(sim);
    }
    raw.push(row);
  }
  // softmax per row
  return raw.map((row) => {
    const max = Math.max(...row);
    const ex = row.map((v) => Math.exp(v - max));
    const s = ex.reduce((a, b) => a + b, 0);
    return ex.map((v) => v / s);
  });
}

let rafId: number | null = null;

export const useNN = create<NNState>((set, get) => ({
  net: initialNet,
  layerSizes: initialLayerSizes,
  activation: "tanh",
  outputActivation: "sigmoid",
  arch: "feedforward",
  input: [0.5, -0.3],
  desiredOutput: [1, 0],
  output: initialNet.activations[initialNet.activations.length - 1].slice(),
  activations: initialNet.getActivations(),
  influence: null,
  edgeContribution: null,
  gradients: null,
  gradMaxAbs: 1,
  mode: "forward",
  phase: "idle",
  timelineProgress: 1,
  playbackSpeed: 1,
  playing: false,
  animating: false,
  animationProgress: initialLayerSizes.length,
  showPulses: true,
  selectedNeuron: null,
  hoveredNeuron: null,
  trainingLoss: [],
  trainingAccuracy: [],
  datasetId: "xor",
  isTraining: false,
  attentionMatrix: null,
  recurrentTrail: null,
  
  // NEW: Text input mode
  inputMode: "numeric",
  textInput: "",
  tokens: [],
  tokenizationProgress: 0,
  
  // NEW: Embeddings
  showEmbeddings: false,
  embeddingDimension: 64,
  tokenAttentionMatrix: null,
  
  // NEW: Signal propagation
  signalParticles: [],
  
  // NEW: Neuron metadata
  neuronMetadata: new Map(),
  
  // NEW: Explanation panel
  showExplanation: false,
  explainedNeuron: null,
  
  // NEW: Education
  educationLevel: "intermediate",
  showMathOverlay: false,
  showHints: true,
  tutorialStep: 0,
  
  // NEW: Camera
  cameraAutoFocus: true,
  cameraFocusNeuron: null,
  
  // NEW: Atmosphere
  atmosphereIntensity: 0.3,
  
  // NEW: Training playground
  miniDataset: [],
  trainingEpochCount: 0,
  trainingCurrentEpoch: 0,
  modelConfidence: 0.5,
  showSidebar: true,

  // NEW ACTIONS
  setInputMode: (mode) => set({ inputMode: mode }),
  
  setTextInput: (text) => set({ textInput: text }),
  
  processTextInput: async () => {
    const { textInput } = get();
    if (!textInput.trim()) {
      set({ tokens: [], tokenAttentionMatrix: null });
      return;
    }

    // Tokenize using simple split
    const words = textInput
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 0);

    // Import engines dynamically
    const { createEmbeddingEngine } = await import("@/engine/embeddingEngine");
    const embEngine = createEmbeddingEngine(64, 42);
    const newTokens = embEngine.createTokens(words);
    const attentionMatrix = embEngine.generateAttentionMatrix(newTokens);

    // Convert input tokens to numeric input for network
    const firstTokenEmbedding = newTokens[0]?.embedding || new Array(2).fill(0);
    const numericInput = firstTokenEmbedding.slice(0, get().layerSizes[0]);

    set({
      tokens: newTokens,
      tokenAttentionMatrix: attentionMatrix,
      input: numericInput,
      phase: "tokenization",
      tokenizationProgress: 1,
    });

    // Auto-run forward pass
    await get().runForward();
  },

  setEducationLevel: (level) => set({ educationLevel: level }),

  toggleExplanation: (neuron) => {
    if (neuron === null) {
      set({ showExplanation: false, explainedNeuron: null });
    } else {
      set({
        showExplanation: true,
        explainedNeuron: neuron,
      });
    }
  },

  toggleEmbeddingView: () => set((s) => ({ showEmbeddings: !s.showEmbeddings })),

  setMathOverlay: (show) => set({ showMathOverlay: show }),

  setCameraAutoFocus: (enabled) => set({ cameraAutoFocus: enabled }),

  setAtmosphereIntensity: (intensity) => set({ atmosphereIntensity: intensity }),

  addSignalParticle: (p) => {
    set((s) => ({
      signalParticles: [...s.signalParticles, p],
    }));
  },

  clearSignals: () => set({ signalParticles: [] }),

  setMiniDataset: (data) => set({ miniDataset: data }),

  setLayerSizes: (sizes) => {
    const safe = sizes.map((n) => Math.max(1, Math.min(16, Math.floor(n))));
    const { activation, outputActivation, input } = get();
    const net = new NeuralNetwork({
      layerSizes: safe,
      activation,
      outputActivation,
      seed: Math.floor(Math.random() * 1e6),
    });
    const newInput =
      input.length === safe[0]
        ? input
        : new Array(safe[0]).fill(0).map((_, i) => input[i] ?? 0);
    net.forward(newInput);
    set({
      net,
      layerSizes: safe,
      input: newInput,
      desiredOutput: new Array(safe[safe.length - 1]).fill(0),
      output: net.activations[net.activations.length - 1].slice(),
      activations: net.getActivations(),
      influence: null,
      edgeContribution: null,
      gradients: null,
      animationProgress: safe.length,
      selectedNeuron: null,
    });
  },

  setActivation: (a) => {
    const { net, input } = get();
    net.activation = a;
    net.forward(input);
    set({
      activation: a,
      activations: net.getActivations(),
      output: net.activations[net.activations.length - 1].slice(),
    });
  },

  setOutputActivation: (a) => {
    const { net, input } = get();
    net.outputActivation = a;
    net.forward(input);
    set({
      outputActivation: a,
      activations: net.getActivations(),
      output: net.activations[net.activations.length - 1].slice(),
    });
  },

  setArch: (a) => {
    // Reshape network to suit architecture
    const cur = get();
    let layerSizes = cur.layerSizes;
    let activation: ActivationName = cur.activation;
    let outputActivation: ActivationName = cur.outputActivation;
    if (a === "transformer") {
      layerSizes = [4, 6, 6, 2];
      activation = "tanh";
    } else if (a === "rnn") {
      layerSizes = [3, 5, 3];
      activation = "tanh";
    } else if (a === "cnn") {
      layerSizes = [9, 6, 4, 2]; // 3x3 grid input
      activation = "relu";
    } else {
      layerSizes = [2, 5, 5, 2];
      activation = "tanh";
      outputActivation = "sigmoid";
    }
    const net = new NeuralNetwork({
      layerSizes,
      activation,
      outputActivation,
      seed: Math.floor(Math.random() * 1e6),
    });
    const input = new Array(layerSizes[0]).fill(0).map(() => Math.random() * 2 - 1);
    net.forward(input);
    set({
      arch: a,
      net,
      layerSizes,
      activation,
      outputActivation,
      input,
      desiredOutput: new Array(layerSizes[layerSizes.length - 1]).fill(0),
      output: net.activations[net.activations.length - 1].slice(),
      activations: net.getActivations(),
      attentionMatrix: a === "transformer" ? buildAttentionMatrix(input) : null,
      recurrentTrail: a === "rnn" ? [] : null,
      influence: null,
      edgeContribution: null,
      gradients: null,
      animationProgress: layerSizes.length,
      selectedNeuron: null,
    });
  },

  setInput: (input) => {
    set({ input: input.slice() });
    if (get().arch === "transformer") {
      set({ attentionMatrix: buildAttentionMatrix(input) });
    }
  },
  setDesiredOutput: (out) => set({ desiredOutput: out.slice() }),
  setMode: (m) => set({ mode: m, influence: null, edgeContribution: null }),
  togglePulses: () => set((s) => ({ showPulses: !s.showPulses })),
  selectNeuron: (n) => set({ selectedNeuron: n }),
  hoverNeuron: (n) => set({ hoveredNeuron: n }),
  setPlaybackSpeed: (s) => set({ playbackSpeed: s }),
  setPhase: (p) => set({ phase: p }),
  setTimelineProgress: (p) => {
    // Manual scrub: derive phase + animationProgress from progress
    const layers = get().layerSizes.length;
    set({ timelineProgress: p });
    // Phase boundaries: input[0..0.05], hidden[0.05..0.55], output[0.55..0.65], loss[0.65..0.7], backprop[0.7..1]
    if (p < 0.05) set({ phase: "input", mode: "forward", animationProgress: 0 });
    else if (p < 0.65) {
      const t = (p - 0.05) / 0.6;
      set({
        phase: p < 0.55 ? "hidden" : "output",
        mode: "forward",
        animationProgress: t * layers,
      });
    } else if (p < 0.7) set({ phase: "loss", mode: "forward", animationProgress: layers });
    else set({ phase: "backprop", mode: "backprop", animationProgress: layers });
  },

  runForward: async () => {
    const { net, input, layerSizes, playbackSpeed } = get();
    net.forward(input);
    set({
      animating: true,
      animationProgress: 0,
      mode: "forward",
      phase: "input",
      influence: null,
      edgeContribution: null,
      gradients: null,
      activations: net.getActivations(),
    });
    const total = layerSizes.length;
    const duration = 1400 / playbackSpeed;
    const start = performance.now();
    return new Promise<void>((resolve) => {
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const progress = t * total;
        set({
          animationProgress: progress,
          phase: t < 0.95 ? "hidden" : "output",
          timelineProgress: 0.05 + t * 0.6,
        });
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          set({
            animating: false,
            animationProgress: total,
            phase: "output",
            timelineProgress: 0.65,
            output: net.activations[net.activations.length - 1].slice(),
          });
          resolve();
        }
      };
      rafId = requestAnimationFrame(tick);
    });
  },

  runReverse: () => {
    const { net, desiredOutput, input } = get();
    net.forward(input);
    const trace = net.traceInfluence(desiredOutput);
    set({
      mode: "reverse",
      phase: "backprop",
      activations: net.getActivations(),
      influence: trace.influence,
      edgeContribution: trace.edgeContribution,
      animationProgress: get().layerSizes.length,
      timelineProgress: 1,
    });
  },

  runFullCycle: async () => {
    const { net, input, desiredOutput, layerSizes, playbackSpeed } = get();
    // Forward
    await get().runForward();
    // Loss flash
    set({ phase: "loss", timelineProgress: 0.68 });
    await new Promise((r) => setTimeout(r, 350 / playbackSpeed));
    // Backprop with gradient capture (do not apply weights — just visualize)
    const grad = net.computeGradients(input, desiredOutput);
    set({
      gradients: grad,
      gradMaxAbs: computeGradMaxAbs(grad),
      mode: "backprop",
      phase: "backprop",
    });
    // Animate progress 1 -> 0 (reverse)
    const duration = 1600 / playbackSpeed;
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        set({
          animationProgress: layerSizes.length * (1 - t),
          timelineProgress: 0.7 + t * 0.3,
        });
        if (t < 1) rafId = requestAnimationFrame(tick);
        else {
          set({ animationProgress: layerSizes.length, timelineProgress: 1 });
          resolve();
        }
      };
      rafId = requestAnimationFrame(tick);
    });
  },

  pause: () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
    set({ animating: false, playing: false });
  },
  resume: () => {
    set({ playing: true });
    void get().runFullCycle();
  },

  reinitWeights: (seed) => {
    const { net, input } = get();
    net.initWeights(seed ?? Math.floor(Math.random() * 1e6));
    net.forward(input);
    set({
      activations: net.getActivations(),
      output: net.activations[net.activations.length - 1].slice(),
      influence: null,
      edgeContribution: null,
      gradients: null,
      trainingLoss: [],
      trainingAccuracy: [],
    });
  },

  loadXorAndTrain: () => {
    const net = new NeuralNetwork({
      layerSizes: [2, 4, 1],
      activation: "tanh",
      outputActivation: "sigmoid",
      seed: 13,
    });
    const losses: number[] = [];
    net.train(XOR_DATA, {
      epochs: 1500,
      lr: 0.2,
      onEpoch: (e, loss) => {
        if (e % 30 === 0) losses.push(loss);
      },
    });
    net.forward([1, 0]);
    set({
      net,
      layerSizes: [2, 4, 1],
      activation: "tanh",
      outputActivation: "sigmoid",
      input: [1, 0],
      desiredOutput: [1],
      activations: net.getActivations(),
      output: net.activations[net.activations.length - 1].slice(),
      influence: null,
      edgeContribution: null,
      trainingLoss: losses,
      animationProgress: 3,
      selectedNeuron: null,
    });
  },

  setDataset: (id) => {
    const ds = DATASETS[id];
    if (!ds) return;
    const { layerSizes } = get();
    // Reshape only IO if needed
    let next = layerSizes.slice();
    next[0] = ds.inputSize;
    next[next.length - 1] = ds.outputSize;
    if (next.length < 3) next = [ds.inputSize, 4, ds.outputSize];
    set({ datasetId: id });
    get().setLayerSizes(next);
  },

  trainEpochs: async (epochs, lr) => {
    const { net, datasetId } = get();
    const ds = DATASETS[datasetId];
    if (!ds) return;
    set({ isTraining: true });
    const losses = get().trainingLoss.slice();
    const accs = get().trainingAccuracy.slice();
    const batchSize = Math.max(1, Math.floor(epochs / 60));
    for (let e = 0; e < epochs; e += batchSize) {
      let loss = 0;
      let correct = 0;
      for (let k = 0; k < batchSize && e + k < epochs; k++) {
        for (const sample of ds.samples) {
          const g = net.computeGradients(sample.x, sample.y);
          loss += g.loss;
          // Apply
          net.applyGradients(g, lr);
        }
      }
      // accuracy snapshot
      for (const sample of ds.samples) {
        const out = net.forward(sample.x);
        const pred = out[0] > 0.5 ? 1 : 0;
        if (pred === sample.y[0]) correct++;
      }
      losses.push(loss / (ds.samples.length * batchSize));
      accs.push(correct / ds.samples.length);
      set({ trainingLoss: losses.slice(), trainingAccuracy: accs.slice() });
      // yield to UI
      await new Promise((r) => setTimeout(r, 16));
    }
    // Final state
    const sample = ds.samples[0];
    net.forward(sample.x);
    set({
      isTraining: false,
      input: sample.x.slice(),
      desiredOutput: sample.y.slice(),
      activations: net.getActivations(),
      output: net.activations[net.activations.length - 1].slice(),
    });
  },

  exportJSON: () => JSON.stringify(get().net.serialize(), null, 2),

  importJSON: (json: string) => {
    const data = JSON.parse(json) as SerializedNetwork;
    const net = NeuralNetwork.fromJSON(data);
    const input = new Array(net.layerSizes[0]).fill(0);
    net.forward(input);
    set({
      net,
      layerSizes: [...net.layerSizes],
      activation: net.activation,
      outputActivation: net.outputActivation,
      input,
      desiredOutput: new Array(net.layerSizes[net.layerSizes.length - 1]).fill(0),
      activations: net.getActivations(),
      output: net.activations[net.activations.length - 1].slice(),
      influence: null,
      edgeContribution: null,
      gradients: null,
      animationProgress: net.layerSizes.length,
    });
  },
  toggleSidebar: () => set((s) => ({ showSidebar: !s.showSidebar })),
}));
