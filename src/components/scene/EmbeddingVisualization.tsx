import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useNN } from "@/store/nnStore";

export function EmbeddingVisualization() {
  const { scene } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const showEmbeddings = useNN((s) => s.showEmbeddings);
  const tokens = useNN((s) => s.tokens);

  useFrame(() => {
    if (!groupRef.current || !showEmbeddings || tokens.length === 0) return;

    groupRef.current.children.length = 0;

    tokens.forEach((token, idx) => {
      // Position this token's embedding visualization
      const x = (idx - (tokens.length - 1) / 2) * 3;

      // Display top dimensions of embedding as vertical bars
      const topDims = Math.min(5, token.embedding.length);

      for (let d = 0; d < topDims; d++) {
        const height = Math.abs(token.embedding[d]) * 2;
        const value = token.embedding[d];

        // Create bar
        const geometry = new THREE.BoxGeometry(0.4, height, 0.1);
        const color = new THREE.Color(token.color);

        const material = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.6,
          wireframe: false,
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x + d * 0.6 - 1, height / 2, 8);

        // Animate based on value
        mesh.scale.y = 0.5 + Math.sin(Date.now() * 0.001 + d) * 0.3;

        groupRef.current!.add(mesh);

        // Add subtle glow lines
        const lineGeo = new THREE.BufferGeometry();
        const positions = new Float32Array([
          x + d * 0.6 - 1,
          0,
          8,
          x + d * 0.6 - 1,
          height,
          8,
        ]);
        lineGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

        const lineMat = new THREE.LineBasicMaterial({
          color,
          transparent: true,
          opacity: 0.3 + Math.abs(value) * 0.3,
        });

        const line = new THREE.Line(lineGeo, lineMat);
        groupRef.current!.add(line);
      }

      // Label
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 32;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "white";
        ctx.font = "12px monospace";
        ctx.textAlign = "center";
        ctx.fillText(token.text.substring(0, 6), 32, 16);
      }

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({ map: texture });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(x, -1.5, 8);
      sprite.scale.set(2, 1, 1);
      groupRef.current!.add(sprite);
    });
  });

  return <group ref={groupRef} />;
}
