// Feedforward Neural Network engine
// Pure JS, no deps. Supports forward pass, activations introspection,
// influence tracing for reverse analysis, save/load to JSON,
// and per-step training that captures gradients for visualization.

export type ActivationName = "relu" | "sigmoid" | "tanh" | "linear";

const ACTIVATIONS: Record<ActivationName, (x: number) => number> = {
  relu: (x) => (x > 0 ? x : 0),
  sigmoid: (x) => 1 / (1 + Math.exp(-x)),
  tanh: (x) => Math.tanh(x),
  linear: (x) => x,
};

const ACTIVATION_DERIV: Record<ActivationName, (y: number, x: number) => number> = {
  relu: (_y, x) => (x > 0 ? 1 : 0),
  sigmoid: (y) => y * (1 - y),
  tanh: (y) => 1 - y * y,
  linear: () => 1,
};

export interface NetworkConfig {
  layerSizes: number[];
  activation: ActivationName;
  outputActivation?: ActivationName;
  seed?: number;
}

export interface SerializedNetwork {
  layerSizes: number[];
  activation: ActivationName;
  outputActivation: ActivationName;
  weights: number[][][];
  biases: number[][];
}

export interface TrainStepResult {
  loss: number;
  deltas: number[][]; // per-layer delta (l>=1)
  gradW: number[][][]; // [layer][to][from] gradient magnitudes (signed)
  gradB: number[][];
  output: number[];
  target: number[];
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class NeuralNetwork {
  layerSizes: number[];
  activation: ActivationName;
  outputActivation: ActivationName;
  weights: number[][][] = [];
  biases: number[][] = [];
  activations: number[][] = [];
  preActivations: number[][] = [];

  constructor(config: NetworkConfig) {
    this.layerSizes = [...config.layerSizes];
    this.activation = config.activation;
    this.outputActivation = config.outputActivation ?? config.activation;
    this.initWeights(config.seed ?? 42);
    this.activations = this.layerSizes.map((n) => new Array(n).fill(0));
    this.preActivations = this.layerSizes.map((n) => new Array(n).fill(0));
  }

  initWeights(seed: number) {
    const rng = makeRng(seed);
    this.weights = [];
    this.biases = [];
    for (let l = 0; l < this.layerSizes.length - 1; l++) {
      const fromN = this.layerSizes[l];
      const toN = this.layerSizes[l + 1];
      const scale = Math.sqrt(2 / fromN);
      const layerW: number[][] = [];
      const layerB: number[] = [];
      for (let i = 0; i < toN; i++) {
        const row: number[] = [];
        for (let j = 0; j < fromN; j++) {
          const u1 = Math.max(rng(), 1e-9);
          const u2 = rng();
          const g = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
          row.push(g * scale);
        }
        layerW.push(row);
        layerB.push((rng() - 0.5) * 0.2);
      }
      this.weights.push(layerW);
      this.biases.push(layerB);
    }
  }

  forward(input: number[]): number[] {
    if (input.length !== this.layerSizes[0]) {
      throw new Error(
        `Input length ${input.length} != input layer size ${this.layerSizes[0]}`
      );
    }
    this.activations = [input.slice()];
    this.preActivations = [input.slice()];
    for (let l = 0; l < this.weights.length; l++) {
      const W = this.weights[l];
      const b = this.biases[l];
      const prev = this.activations[l];
      const isOutput = l === this.weights.length - 1;
      const actFn = ACTIVATIONS[isOutput ? this.outputActivation : this.activation];
      const z: number[] = new Array(W.length);
      const a: number[] = new Array(W.length);
      for (let i = 0; i < W.length; i++) {
        let sum = b[i];
        const row = W[i];
        for (let j = 0; j < row.length; j++) sum += row[j] * prev[j];
        z[i] = sum;
        a[i] = actFn(sum);
      }
      this.preActivations.push(z);
      this.activations.push(a);
    }
    return this.activations[this.activations.length - 1].slice();
  }

  getActivations(): number[][] {
    return this.activations.map((a) => a.slice());
  }

  getWeights(): number[][][] {
    return this.weights.map((W) => W.map((r) => r.slice()));
  }

  /**
   * Computes gradients for a single (x, y) sample without applying them.
   * Used by the visualizer to display flowing backprop streams.
   */
  computeGradients(x: number[], y: number[]): TrainStepResult {
    const out = this.forward(x);
    const L = this.layerSizes.length;
    const deltas: number[][] = new Array(L);
    const outErr = new Array(out.length);
    const zOut = this.preActivations[L - 1];
    const aOut = this.activations[L - 1];
    const dActOut = ACTIVATION_DERIV[this.outputActivation];
    let loss = 0;
    for (let i = 0; i < out.length; i++) {
      const d = out[i] - y[i];
      loss += d * d;
      outErr[i] = d * dActOut(aOut[i], zOut[i]);
    }
    deltas[L - 1] = outErr;
    for (let l = L - 2; l >= 1; l--) {
      const Wnext = this.weights[l];
      const dNext = deltas[l + 1];
      const z = this.preActivations[l];
      const a = this.activations[l];
      const dAct = ACTIVATION_DERIV[this.activation];
      const d = new Array(this.layerSizes[l]).fill(0);
      for (let j = 0; j < this.layerSizes[l]; j++) {
        let s = 0;
        for (let i = 0; i < dNext.length; i++) s += Wnext[i][j] * dNext[i];
        d[j] = s * dAct(a[j], z[j]);
      }
      deltas[l] = d;
    }
    const gradW: number[][][] = this.weights.map((W) => W.map((r) => r.map(() => 0)));
    const gradB: number[][] = this.biases.map((b) => b.map(() => 0));
    for (let l = 0; l < this.weights.length; l++) {
      const prev = this.activations[l];
      const dThis = deltas[l + 1];
      for (let i = 0; i < this.weights[l].length; i++) {
        for (let j = 0; j < this.weights[l][i].length; j++) {
          gradW[l][i][j] = dThis[i] * prev[j];
        }
        gradB[l][i] = dThis[i];
      }
    }
    return { loss, deltas: deltas.slice(1), gradW, gradB, output: out, target: y.slice() };
  }

  applyGradients(grad: TrainStepResult, lr: number) {
    for (let l = 0; l < this.weights.length; l++) {
      for (let i = 0; i < this.weights[l].length; i++) {
        for (let j = 0; j < this.weights[l][i].length; j++) {
          this.weights[l][i][j] -= lr * grad.gradW[l][i][j];
        }
        this.biases[l][i] -= lr * grad.gradB[l][i];
      }
    }
  }

  traceInfluence(desiredOutput: number[]): {
    influence: number[][];
    edgeContribution: number[][][];
    rawInfluence: number[][];
  } {
    const L = this.layerSizes.length;
    const output = this.activations[L - 1] ?? new Array(this.layerSizes[L - 1]).fill(0);
    const outInf = output.map((o, i) => {
      const d = desiredOutput[i] ?? 0;
      return Math.abs(d) + Math.abs(d - o) * 0.5 + 1e-6;
    });
    const rawInfluence: number[][] = new Array(L);
    rawInfluence[L - 1] = outInf;
    const edgeContribution: number[][][] = this.weights.map((W) =>
      W.map((row) => row.map(() => 0))
    );
    for (let l = L - 1; l > 0; l--) {
      const W = this.weights[l - 1];
      const z = this.preActivations[l] ?? new Array(this.layerSizes[l]).fill(0);
      const a = this.activations[l] ?? new Array(this.layerSizes[l]).fill(0);
      const isOutput = l === L - 1;
      const dAct = ACTIVATION_DERIV[isOutput ? this.outputActivation : this.activation];
      const inf = rawInfluence[l];
      const prevInf = new Array(this.layerSizes[l - 1]).fill(0);
      for (let i = 0; i < W.length; i++) {
        const local = inf[i] * Math.abs(dAct(a[i], z[i]));
        const row = W[i];
        for (let j = 0; j < row.length; j++) {
          const contrib = Math.abs(local * row[j]);
          edgeContribution[l - 1][i][j] = contrib;
          prevInf[j] += contrib;
        }
      }
      rawInfluence[l - 1] = prevInf;
    }
    const influence = rawInfluence.map((layer) => {
      const max = layer.reduce((m, v) => (v > m ? v : m), 0) || 1;
      return layer.map((v) => v / max);
    });
    const normEdges = edgeContribution.map((layerE) => {
      let max = 0;
      for (const row of layerE) for (const v of row) if (v > max) max = v;
      const m = max || 1;
      return layerE.map((row) => row.map((v) => v / m));
    });
    return { influence, edgeContribution: normEdges, rawInfluence };
  }

  serialize(): SerializedNetwork {
    return {
      layerSizes: [...this.layerSizes],
      activation: this.activation,
      outputActivation: this.outputActivation,
      weights: this.getWeights(),
      biases: this.biases.map((b) => b.slice()),
    };
  }

  static fromJSON(data: SerializedNetwork): NeuralNetwork {
    const net = new NeuralNetwork({
      layerSizes: data.layerSizes,
      activation: data.activation,
      outputActivation: data.outputActivation,
    });
    net.weights = data.weights.map((W) => W.map((r) => r.slice()));
    net.biases = data.biases.map((b) => b.slice());
    return net;
  }

  train(
    data: { x: number[]; y: number[] }[],
    opts: { epochs: number; lr: number; onEpoch?: (epoch: number, loss: number) => void } = {
      epochs: 2000,
      lr: 0.1,
    }
  ): number {
    const { epochs, lr, onEpoch } = opts;
    let lastLoss = 0;
    for (let epoch = 0; epoch < epochs; epoch++) {
      let loss = 0;
      for (const sample of data) {
        const g = this.computeGradients(sample.x, sample.y);
        loss += g.loss;
        this.applyGradients(g, lr);
      }
      lastLoss = loss / data.length;
      onEpoch?.(epoch, lastLoss);
    }
    return lastLoss;
  }
}

// -------- Datasets --------

export interface Dataset {
  id: string;
  name: string;
  inputSize: number;
  outputSize: number;
  samples: { x: number[]; y: number[] }[];
}

export const DATASETS: Record<string, Dataset> = {
  xor: {
    id: "xor",
    name: "XOR",
    inputSize: 2,
    outputSize: 1,
    samples: [
      { x: [0, 0], y: [0] },
      { x: [0, 1], y: [1] },
      { x: [1, 0], y: [1] },
      { x: [1, 1], y: [0] },
    ],
  },
  and: {
    id: "and",
    name: "AND",
    inputSize: 2,
    outputSize: 1,
    samples: [
      { x: [0, 0], y: [0] },
      { x: [0, 1], y: [0] },
      { x: [1, 0], y: [0] },
      { x: [1, 1], y: [1] },
    ],
  },
  circle: {
    id: "circle",
    name: "Circle (in/out)",
    inputSize: 2,
    outputSize: 1,
    samples: (() => {
      const out: { x: number[]; y: number[] }[] = [];
      const rng = makeRng(99);
      for (let i = 0; i < 80; i++) {
        const x = rng() * 2 - 1;
        const y = rng() * 2 - 1;
        out.push({ x: [x, y], y: [x * x + y * y < 0.5 ? 1 : 0] });
      }
      return out;
    })(),
  },
};

export const XOR_DATA = DATASETS.xor.samples;
