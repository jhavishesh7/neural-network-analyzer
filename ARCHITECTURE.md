# Neural Lens Architecture Overview

## System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      USER INTERFACE LAYER                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐   │
│  │  TextInputMode   │  │ ControlsPanel    │  │ Educational │   │
│  │  - Numeric       │  │ - Architecture   │  │ Overlay      │   │
│  │  - Text          │  │ - Training       │  │ - Beginner   │   │
│  │  - Tokenization  │  │ - Playback Speed │  │ - Intermediate
│  └────────┬─────────┘  └──────────────────┘  │ - Advanced   │   │
│           │                                    └──────────────┘   │
│  ┌────────┴──────────────────────────────────────────────────┐   │
│  │        Interactive 3D Scene (React Three Fiber)          │   │
│  │                                                            │   │
│  │  ┌──────────────────┐  ┌────────────────┐               │   │
│  │  │  Neurons.tsx     │  │  Connections   │               │   │
│  │  │  (glowing balls) │  │  (lines)       │               │   │
│  │  └──────────────────┘  └────────────────┘               │   │
│  │         ▲                       ▲                        │   │
│  │         │                       │                        │   │
│  │  ┌──────┴────────────────────────────────────────┐      │   │
│  │  │    NEW: Signal Propagation Layer             │      │   │
│  │  │  - SignalPropagation.tsx (animated particles)│      │   │
│  │  │  - TokenParticles.tsx (text animation)       │      │   │
│  │  │  - EmbeddingVisualization.tsx (vectors)      │      │   │
│  │  │  - AttentionArcs.tsx (token relationships)   │      │   │
│  │  └──────────────────────────────────────────────┘      │   │
│  │         ▲                                               │   │
│  │         │                                               │   │
│  │  ┌──────┴───────────────────────────────────────┐      │   │
│  │  │  CinematicCamera.tsx                         │      │   │
│  │  │  - Intelligent camera focusing               │      │   │
│  │  │  - Follows active neurons                    │      │   │
│  │  │  - Orbits selected neuron                    │      │   │
│  │  └────────────────────────────────────────────┘      │   │
│  │                                                        │   │
│  │  + FloatingUI Panels:                                │   │
│  │    - NeuronInspector.tsx                            │   │
│  │    - EducationalOverlay.tsx                         │   │
│  │    - ThoughtTimeline.tsx                            │   │
│  └────────────────────────────────────────────────────┘   │
│           ▲                                                 │
└───────────┼─────────────────────────────────────────────────┘
            │
            │ uses
            │
┌───────────┴──────────────────────────────────────────────────┐
│              STATE MANAGEMENT LAYER (Zustand)                │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────────────────────────────────────────────┐ │
│  │         useNN Store (nnStore.ts)                       │ │
│  │                                                        │ │
│  │  ORIGINAL STATE:                                      │ │
│  │  - net, layerSizes, input, output                    │ │
│  │  - activations, gradients                            │ │
│  │  - mode, phase, playing                              │ │
│  │  - training data, metrics                            │ │
│  │                                                        │ │
│  │  NEW STATE (Teaching Features):                       │ │
│  │  - inputMode, textInput, tokens                       │ │
│  │  - tokenAttentionMatrix                              │ │
│  │  - signalParticles[]                                 │ │
│  │  - selectedNeuron, explainedNeuron                    │ │
│  │  - educationLevel                                     │ │
│  │  - cameraAutoFocus, cameraFocusNeuron               │ │
│  │  - atmosphereIntensity                               │ │
│  │                                                        │ │
│  │  ORIGINAL ACTIONS:                                    │ │
│  │  - setInput, runForward, runFullCycle                │ │
│  │  - trainEpochs, setArch                              │ │
│  │                                                        │ │
│  │  NEW ACTIONS:                                         │ │
│  │  - processTextInput()                                │ │
│  │  - toggleExplanation()                               │ │
│  │  - setEducationLevel()                               │ │
│  │  - addSignalParticle()                               │ │
│  │                                                        │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
            ▲
            │ uses
            │
┌───────────┴──────────────────────────────────────────────────┐
│                ENGINE LAYER (/src/engine/)                    │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────┐  ┌──────────────────────────────┐ │
│  │ EmbeddingEngine      │  │ TokenizationEngine           │ │
│  │                      │  │                              │ │
│  │ - generateEmbedding()│  │ - tokenize(text)             │ │
│  │ - createTokens()     │  │ - subwordTokenize()          │ │
│  │ - cosineSimilarity() │  │ - extractKeywords()          │ │
│  │ - getSemanticCluster│  │ - getStats()                 │ │
│  │ - generateAttention  │  │                              │ │
│  │   Matrix()           │  │                              │ │
│  └──────────────────────┘  └──────────────────────────────┘ │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ PropagationEngine                                    │   │
│  │                                                      │   │
│  │ - addSignal(from, to, activation)                   │   │
│  │ - burst(connection, count)                          │   │
│  │ - generateSparkTrail()                              │   │
│  │ - updateConnections(connections)                    │   │
│  │ - update(deltaTime)                                 │   │
│  │                                                      │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  (Future additions)                                          │
│  - MathExplainerEngine                                       │
│  - AttentionEngine                                           │
│  - TrainingVisualizationEngine                              │
│                                                               │
└──────────────────────────────────────────────────────────────┘
            ▲
            │ uses
            │
┌───────────┴──────────────────────────────────────────────────┐
│          NEURAL NETWORK CORE (neuralNet.ts)                   │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  NeuralNetwork class:                                        │
│  - forward(input) → activations                             │
│  - backward(target) → gradients                             │
│  - computeGradients(x, y) → TrainStepResult                │
│  - applyGradients(grads, lr)                                │
│                                                               │
│  Supported activations:                                      │
│  - ReLU, Sigmoid, Tanh, Linear                              │
│                                                               │
│  Data structures:                                            │
│  - weights: number[][][]  (layer, to, from)                 │
│  - biases: number[][]     (layer, neuron)                   │
│  - activations: number[][]                                  │
│                                                               │
└──────────────────────────────────────────────────────────────┘
```

## Data Flow: Text Processing

```
User Input
    ↓
"The cat sat on the mat"
    ↓
[ControlsPanel / TextInputMode]
    ↓
setTextInput("The cat sat on the mat")
    ↓
[Store Action: processTextInput()]
    ↓
TokenizationEngine.tokenize()
    ↓
["The", "cat", "sat", "on", "the", "mat"]
    ↓
EmbeddingEngine.createTokens()
    ↓
[
  { id: "token-0", text: "The", embedding: [...], color: "#cccccc", ... },
  { id: "token-1", text: "cat", embedding: [...], color: "#ff006e", ... },
  { id: "token-2", text: "sat", embedding: [...], color: "#00d9ff", ... },
  ...
]
    ↓
EmbeddingEngine.generateAttentionMatrix()
    ↓
Store updated:
  - tokens: Token[]
  - tokenAttentionMatrix: number[][]
  - input: first token embedding → numeric
    ↓
[setInput(numericInput)]
    ↓
[runForward()]
    ↓
Network.forward(input)
    ↓
Activations computed
    ↓
[Propagation Engine creates signal particles]
    ↓
[Three.js renders everything]
    ↓
[TokenParticles.tsx animates tokens flowing in]
    ↓
Visual Result:
Token cards fly from top → land on input neurons → activate → ripple through network
```

## Data Flow: Neuron Inspection

```
User clicks neuron in 3D scene
    ↓
[Neurons.tsx / Connections.tsx raycast detection]
    ↓
selectNeuron({ layer: 1, index: 3 })
    ↓
Store updates:
  - selectedNeuron: { layer: 1, index: 3 }
    ↓
[NeuronInspector.tsx component mounts]
    ↓
Calculate neuron metadata:
  - activation = activations[1][3] = 0.82
  - tokenInfluence = similarity between token embeddings and neuron weight vectors
  - semanticCluster = categorize based on activation pattern
    ↓
Display in floating panel:
  ┌─────────────────────┐
  │ Neuron L1:N3        │
  │ Activation: 0.82    │
  │ Confidence: 82%     │
  │                     │
  │ Token Influence:    │
  │ "cat" → 67%         │
  │ "sat" → 14%         │
  │                     │
  │ Pattern:            │
  │ Action verb cluster │
  └─────────────────────┘
    ↓
[CinematicCamera focuses on neuron if autoFocus enabled]
    ↓
Visual: Neuron glows cyan, edges highlight
```

## State Update Cascades

### When Mode Changes (e.g., "forward" → "backprop")
```
setMode("backprop")
    ↓
Store updates: mode = "backprop"
    ↓
Components observe mode change:
    - NetworkScene sees architecture should show backprop flows
    - SignalPropagation reverses particle direction (red)
    - Timeline updates progress visualization
    - Explanation panels update text
```

### When Text is Processed
```
processTextInput()
    ↓
1. Tokenize text
2. Generate embeddings
3. Create attention matrix
4. Convert embedding to numeric
5. Call runForward()
    ↓
runForward()
    ↓
1. Network computes forward pass
2. activations populated
3. PropagationEngine creates signals
4. TokenParticles animation starts
5. CinematicCamera focuses
6. NeuronInspector updates if neuron selected
7. ThoughtTimeline advances
    ↓
Visual cascade:
Tokens dissolve → flow through network → neurons glow → connections brighten → particles move → output appears
```

## Component Hierarchy

```
Index.tsx (pages/Index.tsx)
├── ControlsPanel
│   ├── TextInputMode
│   │   ├── Tabs (numeric/text)
│   │   ├── Input fields or text area
│   │   └── Token display cards
│   ├── Architecture buttons
│   ├── Training controls
│   └── ... existing controls
├── NetworkScene (Canvas)
│   ├── Neurons
│   ├── Connections
│   ├── SignalPropagation
│   ├── TokenParticles
│   ├── EmbeddingVisualization
│   ├── AttentionArcs
│   ├── RecurrentLoops
│   ├── LayerLabels
│   ├── NeuronTooltip
│   ├── CinematicCamera
│   ├── OrbitControls
│   └── EffectComposer (Bloom, Vignette)
├── LilGuiPanel
├── ThoughtTimeline
├── EducationalOverlay
│   └── Mode selector buttons
├── NeuronInspector
│   ├── Activation meter
│   ├── Confidence bar
│   └── Token influence list
└── ... header info
```

## Key Optimization Strategies

### 1. Three.js Performance
```
SignalPropagation.tsx
├── useRef for mesh instancing
├── Map<id, particle> for O(1) lookup
├── Single BufferGeometry for multiple particles
└── LineSegments instead of individual lines

TokenParticles.tsx
├── Particle lifecycle management (auto cleanup)
├── Canvas texture rendering (once per token)
└── Easing functions (smooth motion)

EmbeddingVisualization.tsx
├── Only renders when showEmbeddings = true
├── Reuses geometry across bars
└── Minimal update frequency
```

### 2. React Rendering
```
Store uses selectors:
  const myValue = useNN((s) => s.myValue)
  
This ensures components only re-render when that specific value changes,
not when entire store updates.

useFrame() for Three.js updates prevents React re-renders.
```

### 3. Memory Management
```
ParticlesRef tracks lifecycle:
├── Created when particle added
├── Updated each frame with delta time
├── Removed when lifetime expires
└── Map cleaned up to prevent memory leaks
```

## Extensibility Points

### Adding a New Phase Type
1. Add to `type Phase` in store
2. Add UI/animations for that phase in components
3. Update ThoughtTimeline to show it

### Adding a New Activation Function
1. Add to `ACTIVATIONS` object in neuralNet.ts
2. Add to UI selector in ControlsPanel
3. Add educational explanation for Advanced mode

### Adding a New Education Level
1. Add to `EducationLevel` type
2. Add to `EDUCATION_MODES` array
3. Conditionally render UI based on level

### Adding a New Visualization Effect
1. Create in `/src/components/scene/NewEffect.tsx`
2. Import in NetworkScene.tsx
3. Add to store if state needed
4. Control via existing/new UI

---

## Summary

**Neural Lens** is built on a modular, extensible architecture where:

- **Engines** handle core logic (tokenization, embeddings, signals)
- **Store** manages state and provides actions
- **Components** react to state changes and render UI
- **Three.js** visualizations bring it to life
- **Education modes** tailor content to audience
- **Performance** is prioritized through smart rendering

The system is designed so that **new features can be added without disrupting existing ones**, and all parts work together to create a seamless, cinematic learning experience.

Every component serves a purpose. Every animation teaches. Every interaction matters.

This is Neural Lens: an AI cognition visualization engine.
