import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useNN } from "@/store/nnStore";
import { useNetworkLayout } from "@/hooks/useNetworkLayout";

interface EdgeMeta {
  layer: number;
  to: number;
  from: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  weight: number;
  absMax: number;
}

const MAX_PULSES = 1200;

export function Connections() {
  const { positions } = useNetworkLayout();
  const weights = useNN((s) => s.net.getWeights());
  const mode = useNN((s) => s.mode);
  const animationProgress = useNN((s) => s.animationProgress);
  const showPulses = useNN((s) => s.showPulses);
  const edgeContribution = useNN((s) => s.edgeContribution);
  const selected = useNN((s) => s.selectedNeuron);
  const gradients = useNN((s) => s.gradients);
  const gradMaxAbs = useNN((s) => s.gradMaxAbs);
  const playbackSpeed = useNN((s) => s.playbackSpeed);

  const edges = useMemo<EdgeMeta[]>(() => {
    const out: EdgeMeta[] = [];
    for (let l = 0; l < weights.length; l++) {
      const W = weights[l];
      let absMax = 1e-6;
      for (const row of W) for (const w of row) if (Math.abs(w) > absMax) absMax = Math.abs(w);
      for (let i = 0; i < W.length; i++) {
        for (let j = 0; j < W[i].length; j++) {
          const from = positions[l][j];
          const to = positions[l + 1][i];
          out.push({
            layer: l,
            to: i,
            from: j,
            start: new THREE.Vector3(...from.position),
            end: new THREE.Vector3(...to.position),
            weight: W[i][j],
            absMax,
          });
        }
      }
    }
    return out;
  }, [weights, positions]);

  const linesGeom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positionsArr = new Float32Array(edges.length * 6);
    const colorsArr = new Float32Array(edges.length * 6);
    for (let e = 0; e < edges.length; e++) {
      const { start, end } = edges[e];
      positionsArr.set([start.x, start.y, start.z, end.x, end.y, end.z], e * 6);
    }
    g.setAttribute("position", new THREE.BufferAttribute(positionsArr, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colorsArr, 3));
    return g;
  }, [edges]);

  const linesRef = useRef<THREE.LineSegments>(null);

  const pulseGeom = useMemo(() => new THREE.SphereGeometry(0.09, 12, 12), []);
  const pulseMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#67e8f9"),
        transparent: true,
        toneMapped: false,
      }),
    []
  );
  const pulsesRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const colors = linesGeom.getAttribute("color") as THREE.BufferAttribute;
    const colArr = colors.array as Float32Array;
    const positive = new THREE.Color("#06b6d4");
    const negative = new THREE.Color("#ef4444");
    const gradColor = new THREE.Color("#f43f5e");

    for (let e = 0; e < edges.length; e++) {
      const edge = edges[e];
      const wn = Math.min(1, Math.abs(edge.weight) / edge.absMax);
      let baseColor = edge.weight >= 0 ? positive : negative;
      let alpha = 0.15 + wn * 0.55;

      if (mode === "forward") {
        const d = animationProgress - edge.layer;
        if (d <= 0) alpha *= 0.05;
        else if (d < 1) alpha *= 0.05 + d * 0.95;
      }

      if (mode === "reverse" && edgeContribution) {
        const c = edgeContribution[edge.layer]?.[edge.to]?.[edge.from] ?? 0;
        alpha = 0.04 + c * 0.95;
      }

      if (mode === "backprop" && gradients) {
        const g = Math.abs(gradients.gradW[edge.layer]?.[edge.to]?.[edge.from] ?? 0);
        const gn = Math.min(1, g / gradMaxAbs);
        // backward wave: edge active when reverse front passes its layer
        const layersTotal = positions.length;
        const front = animationProgress; // moves L..0
        const layerCenter = edge.layer + 0.5;
        const dist = Math.abs(front - layerCenter);
        const wave = Math.max(0, 1 - dist * 0.9);
        alpha = 0.05 + gn * (0.2 + wave * 0.8);
        baseColor = gradColor;
      }

      if (selected) {
        const isConnected =
          (selected.layer === edge.layer && selected.index === edge.from) ||
          (selected.layer === edge.layer + 1 && selected.index === edge.to);
        if (isConnected) alpha = Math.min(1, alpha + 0.4);
        else alpha *= 0.25;
      }

      const c = baseColor.clone().multiplyScalar(alpha);
      colArr[e * 6 + 0] = c.r;
      colArr[e * 6 + 1] = c.g;
      colArr[e * 6 + 2] = c.b;
      colArr[e * 6 + 3] = c.r;
      colArr[e * 6 + 4] = c.g;
      colArr[e * 6 + 5] = c.b;
    }
    colors.needsUpdate = true;

    if (pulsesRef.current && showPulses) {
      const t = clock.getElapsedTime() * playbackSpeed;
      let visible = 0;
      const inst = pulsesRef.current;
      for (let e = 0; e < edges.length; e++) {
        const edge = edges[e];
        const wn = Math.min(1, Math.abs(edge.weight) / edge.absMax);
        let show = false;
        let progress = 0;
        let scale = 0.5 + wn * 1.2;
        let color = edge.weight >= 0 ? "#67e8f9" : "#fca5a5";

        if (mode === "forward") {
          const d = animationProgress - edge.layer;
          if (d > 0 && d < 1.05) {
            show = wn > 0.15;
            progress = Math.min(1, d);
          }
        } else if (mode === "reverse" && edgeContribution) {
          const c = edgeContribution[edge.layer]?.[edge.to]?.[edge.from] ?? 0;
          if (c > 0.25) {
            show = true;
            progress = 1 - ((t * 0.6 + edge.layer * 0.25) % 1);
            scale = 0.6 + c * 1.6;
            color = "#c084fc";
          }
        } else if (mode === "backprop" && gradients) {
          const g = Math.abs(gradients.gradW[edge.layer]?.[edge.to]?.[edge.from] ?? 0);
          const gn = Math.min(1, g / gradMaxAbs);
          const front = animationProgress;
          const layerCenter = edge.layer + 0.5;
          const dist = Math.abs(front - layerCenter);
          if (gn > 0.05 && dist < 1.2) {
            show = true;
            // travel end -> start (backwards)
            progress = 1 - ((t * 0.9 + e * 0.0011) % 1);
            scale = 0.5 + gn * 2.0;
            color = "#fb7185";
          }
        } else {
          if (wn > 0.45) {
            show = true;
            progress = (t * 0.25 + edge.layer * 0.3 + e * 0.0007) % 1;
            scale = 0.4 + wn * 0.6;
          }
        }

        if (!show) continue;
        const pos = new THREE.Vector3().lerpVectors(edge.start, edge.end, progress);
        dummy.position.copy(pos);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        inst.setMatrixAt(visible, dummy.matrix);
        inst.setColorAt(visible, new THREE.Color(color));
        visible++;
        if (visible >= MAX_PULSES) break;
      }
      inst.count = visible;
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    } else if (pulsesRef.current) {
      pulsesRef.current.count = 0;
    }
  });

  return (
    <group>
      <lineSegments ref={linesRef} geometry={linesGeom}>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={1}
          toneMapped={false}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
      <instancedMesh
        ref={pulsesRef}
        args={[pulseGeom, pulseMat, MAX_PULSES]}
        frustumCulled={false}
      />
    </group>
  );
}
