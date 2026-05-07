import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { Suspense } from "react";
import { Neurons } from "./Neurons";
import { Connections } from "./Connections";
import { NeuronTooltip } from "./NeuronTooltip";
import { LayerLabels } from "./LayerLabels";
import { AttentionArcs } from "./AttentionArcs";
import { RecurrentLoops } from "./RecurrentLoops";

export function NetworkScene() {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [3, 1, 13], fov: 42 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["#0a0f1a"]} />
      <fog attach="fog" args={["#0a0f1a", 18, 38]} />

      <ambientLight intensity={0.35} />
      <directionalLight
        position={[6, 10, 6]}
        intensity={0.8}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-8, -6, 4]} intensity={0.3} color="#a855f7" />
      <pointLight position={[8, 6, -4]} intensity={0.3} color="#22d3ee" />

      <Suspense fallback={null}>
        {/* Core network visualization */}
        <Connections />
        <Neurons />
        <LayerLabels />
        
        {/* Core network visualization */}
        <AttentionArcs />
        <RecurrentLoops />
        
        {/* UI */}
        <NeuronTooltip />
      </Suspense>

      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        minDistance={6}
        maxDistance={32}
        makeDefault
      />

      <EffectComposer>
        <Bloom
          intensity={0.9}
          luminanceThreshold={0.15}
          luminanceSmoothing={0.6}
          mipmapBlur
        />
        <Vignette eskil={false} offset={0.2} darkness={0.6} />
      </EffectComposer>
    </Canvas>
  );
}
