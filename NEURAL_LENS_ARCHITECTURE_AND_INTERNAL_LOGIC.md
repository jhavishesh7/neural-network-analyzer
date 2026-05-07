# Neural Lens: Technical Architecture & System Documentation

## 1. Executive Summary

Neural Lens is a state-of-the-art, interactive 3D neural network visualizer designed to bridge the gap between abstract mathematical concepts and intuitive visual reasoning. It provides a real-time, high-fidelity window into the "black box" of AI, allowing users to observe how information flows, how weights adapt, and how neurons collaborate to solve complex problems.

The system is built on a custom-designed neural network engine that runs entirely in the browser, coupled with a sophisticated 3D rendering pipeline using Three.js and React Three Fiber. Every visualization you see is backed by real mathematical operations, not simulated animations.

---

## 2. Mathematical Foundation: The Neural Engine

The heart of Neural Lens resides in `src/utils/neuralNet.ts`. This is a pure TypeScript implementation of a feedforward neural network, supporting deep architectures, multiple activation functions, and automated differentiation for backpropagation.

### 2.1 The Forward Pass
The forward pass is the process where input data traverses the network to produce an output. Mathematically, for each layer $l$:

$$z^{(l)} = W^{(l)} a^{(l-1)} + b^{(l)}$$
$$a^{(l)} = \sigma(z^{(l)})$$

Where:
- $W^{(l)}$ is the weight matrix for layer $l$.
- $a^{(l-1)}$ is the activation vector from the previous layer.
- $b^{(l)}$ is the bias vector.
- $\sigma$ is the non-linear activation function.

In our implementation, this is handled by the `forward()` method of the `NeuralNetwork` class:

```typescript
forward(input: number[]): number[] {
  this.activations = [input.slice()];
  this.preActivations = [input.slice()];
  for (let l = 0; l < this.weights.length; l++) {
    const W = this.weights[l];
    const b = this.biases[l];
    const prev = this.activations[l];
    // Matrix multiplication + bias addition
    // Activation function application
    // ...
  }
}
```

### 2.2 Backpropagation & Gradient Descent
To train the network, we use Gradient Descent. This requires calculating the partial derivative of the loss function with respect to every weight and bias in the network.

The loss function $L$ used is Mean Squared Error (MSE):
$$L = \frac{1}{n} \sum (y_{pred} - y_{true})^2$$

The engine implements `computeGradients()`, which captures the "flow" of error backwards through the network. This is what you see during the "Backprop" phase of the visualization.

1. **Output Error**: $\delta^{(L)} = \nabla_a L \odot \sigma'(z^{(L)})$
2. **Hidden Error**: $\delta^{(l)} = ((W^{(l+1)})^T \delta^{(l+1)}) \odot \sigma'(z^{(l)})$
3. **Weight Gradients**: $\frac{\partial L}{\partial W^{(l)}} = \delta^{(l)} (a^{(l-1)})^T$

### 2.3 Influence Tracing
One of the unique features of Neural Lens is "Reverse Influence Tracing". This algorithm doesn't just show gradients; it calculates the "responsibility" of each neuron for a specific output result.

We use a variation of Layer-wise Relevance Propagation (LRP) to distribute the output value back through the connections based on the absolute weight-activation contribution:

$$R_j^{(l)} = \sum_i \frac{|w_{ij} a_j|}{\sum_k |w_{ik} a_k|} R_i^{(l+1)}$$

This allows the UI to highlight exactly which "pathway" in the brain is most active for a given decision.

---

## 3. The 3D Rendering Pipeline

The visualization is rendered in `src/components/scene/NetworkScene.tsx` using **React Three Fiber (R3F)**. This layer converts the abstract array data from the store into a vibrant, physical space.

### 3.1 Neuron Geometry
Each neuron is represented as a sphere whose size and "glow" are driven by its current activation value. 
- **Active Neurons**: Brighter, larger, and emit a primary-colored pulse.
- **Inhibitory Neurons**: Shift towards red tones.
- **Excitatory Neurons**: Shift towards cyan/blue tones.

### 3.2 Dynamic Edges (Synapses)
Edges between neurons are rendered as lines with varying thickness and color.
- **Cyan Lines**: Positive weights.
- **Red Lines**: Negative weights.
- **Signal Pulses**: Small "particles" (rendered via `SignalParticle` logic) that travel along the edges during the forward pass to represent data packets moving through the system.

### 3.3 Post-Processing
To achieve the "Premium" look, we employ a custom post-processing stack via `@react-three/postprocessing`:
- **Bloom**: Creates the "neon" glow effect for active neurons and signal paths.
- **Vignette**: Focuses the viewer's eye on the center of the network.
- **Chromatic Aberration**: Adds a subtle high-tech distortion at the edges of the frame.

---

## 4. State Management: The Global Nervous System

We use **Zustand** (`src/store/nnStore.ts`) as our high-performance state orchestrator. Because neural networks require rapid updates (often 60fps for animations), we avoid standard React state for the "hot path" and instead use a centralized store that components subscribe to selectively.

### 4.1 The Phase System
The visualization is governed by a `Phase` state machine:
- `idle`: Waiting for input.
- `input`: Data being tokenized or numeric inputs being set.
- `hidden`: Forward propagation through hidden layers.
- `output`: Result calculation.
- `loss`: Error calculation (flashes the output layer).
- `backprop`: Gradients flowing backwards.

### 4.2 Timeline Management
The `timelineProgress` variable (0 to 1) allows the user to scrub through the entire execution cycle. This is linked to the `ThoughtTimeline` component at the bottom of the screen.

---

## 5. UI Architecture: The Command Center

The UI is designed to feel like a scientific instrument—sleek, dark, and packed with information.

### 5.1 ControlsPanel (`src/components/ControlsPanel.tsx`)
This is the primary interaction point. It allows users to:
- Switch between **Forward**, **Reverse**, and **Backprop** modes.
- Select model presets (Feedforward, RNN, Transformer, CNN).
- Adjust architecture (add/remove layers, change neuron counts).
- Manage datasets (XOR, AND, Circle).
- Control training parameters (epochs, learning rate).

### 5.2 NeuronInspector (`src/components/NeuronInspector.tsx`)
When a user clicks a neuron in the 3D scene, this panel slides out to reveal:
- The exact activation value.
- The learned "pattern" or "semantic meaning" simulated for that neuron.
- A confidence score.

---

## 6. Design Principles: The "Neon Dashboard" Aesthetic

Neural Lens follows a strict design system defined in `src/index.css` and `tailwind.config.ts`.

### 6.1 Color Palette (HSL)
- **Background**: Deep space navy (`hsl(222 28% 6%)`).
- **Primary (Cyan)**: Represents data, positive flow, and success.
- **Accent (Purple)**: Used for secondary actions and "thinking" states.
- **Destructive (Red)**: Represents negative weights and error/loss.

### 6.2 Glassmorphism & Depth
Every UI element uses a semi-transparent background with a heavy backdrop blur (`backdrop-blur-md`). This creates a sense of depth, suggesting the UI is floating in front of the neural network.

### 6.3 Typography
We use **Inter** for UI clarity and a **Monospace** font (SF Mono / JetBrains Mono) for all data points, reinforcing the technical nature of the engine.

---

## 7. Advanced Features: Text & Tokenization

Neural Lens includes a simulated **Transformer-style** text processing mode.
- When in "Text" mode, input strings are split into tokens.
- Each token is assigned a color and a simulated embedding.
- An **Attention Matrix** is generated, showing how the network "attends" to different parts of the input sequence.

---

## 8. Development & Implementation Guide

### 8.1 Local Setup
1. `npm install`: Installs dependencies including Three.js and Radix UI.
2. `npm run dev`: Starts the Vite development server.
3. `npm run build`: Generates the optimized production bundle.

### 8.2 Component Structure
The project follows a modular structure:
- `src/components/ui/`: Atomic Radix components (Buttons, Inputs, etc.).
- `src/components/scene/`: All 3D-related logic.
- `src/store/`: Centralized business logic.
- `src/engine/`: specialized logic for embeddings and propagation.

---

## 9. Conclusion: The Future of Explainability

Neural Lens is not just a tool; it's an educational platform. By making the invisible visible, it empowers the next generation of AI researchers and developers to understand the core mechanics of the systems they build. Whether you are adjusting a single weight or observing a full backpropagation cycle, you are seeing the true physics of intelligence.

---

## 10. Technical Appendix: Variable Reference

| Variable | Description | Location |
|---|---|---|
| `net` | The `NeuralNetwork` instance | `nnStore` |
| `layerSizes` | Array of integers defining the architecture | `nnStore` |
| `activations` | 2D array of current neuron values | `nnStore` |
| `timelineProgress` | 0..1 value for animation scrubbing | `nnStore` |
| `showSidebar` | Boolean for UI state | `nnStore` |

---
*Document Version: 1.2.0*
*Author: Antigravity AI Assistant*
*Date: 2026-05-07*
