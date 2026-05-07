import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useNN } from "@/store/nnStore";

interface TokenParticle {
  token: string;
  position: THREE.Vector3;
  targetPosition: THREE.Vector3;
  progress: number;
  color: string;
  createdAt: number;
}

export function TokenParticles() {
  const { scene } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const tokens = useNN((s) => s.tokens);
  const tokenizationProgress = useNN((s) => s.tokenizationProgress);
  const layerSizes = useNN((s) => s.layerSizes);

  const particlesRef = useRef<TokenParticle[]>([]);

  // Initialize particles when tokens change
  useEffect(() => {
    if (tokens.length > 0 && tokenizationProgress === 1) {
      const newParticles: TokenParticle[] = tokens.map((token, idx) => {
        // Start position: above the scene
        const startX = (idx - tokens.length / 2) * 1.5;
        const startPos = new THREE.Vector3(startX, 6, -2);

        // Target: first layer neurons
        const targetX = -((layerSizes.length - 1) / 2) * 4;
        const targetY = (idx - (layerSizes[0] - 1) / 2) * (8 / layerSizes[0]);
        const targetPos = new THREE.Vector3(targetX, targetY, 0);

        return {
          token: token.text,
          position: startPos.clone(),
          targetPosition: targetPos,
          progress: 0,
          color: token.color,
          createdAt: Date.now(),
        };
      });

      particlesRef.current = newParticles;
    }
  }, [tokens, tokenizationProgress, layerSizes]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    // Update particles
    const now = Date.now();
    particlesRef.current.forEach((particle) => {
      const elapsed = now - particle.createdAt;
      particle.progress = Math.min(1, elapsed / 1200); // 1.2 second animation

      // Easing: ease-out cubic
      const easeProgress =
        1 - Math.pow(1 - particle.progress, 3);

      particle.position.lerpVectors(
        particle.targetPosition.clone().add(new THREE.Vector3(0, 6, -2)),
        particle.targetPosition,
        easeProgress
      );
    });

    // Clear and redraw
    groupRef.current.children.length = 0;

    particlesRef.current.forEach((particle) => {
      // Token label sphere
      const geometry = new THREE.SphereGeometry(0.3, 16, 16);
      const color = particle.color.startsWith("hsl")
        ? new THREE.Color(particle.color)
        : new THREE.Color(particle.color);

      const material = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.8,
        metalness: 0.3,
        roughness: 0.4,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(particle.position);

      // Scale based on progress
      mesh.scale.setScalar(0.5 + particle.progress * 0.5);

      // Opacity based on progress
      material.transparent = true;
      material.opacity = Math.sin(particle.progress * Math.PI);

      groupRef.current!.add(mesh);

      // Add text sprite (simplified as a smaller indicator)
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 64;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "rgba(0, 0, 0, 0)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = color.getStyle();
        ctx.font = "bold 40px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(particle.token.substring(0, 3).toUpperCase(), 64, 32);
      }

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({ map: texture });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.copy(particle.position);
      sprite.scale.set(1, 0.5, 1);
      groupRef.current!.add(sprite);

      // Trail effect
      if (particle.progress > 0.1 && particle.progress < 0.95) {
        const trailGeo = new THREE.BufferGeometry();
        const trailStart = particle.targetPosition
          .clone()
          .add(new THREE.Vector3(0, 6, -2));
        const positions = new Float32Array([
          trailStart.x,
          trailStart.y,
          trailStart.z,
          particle.position.x,
          particle.position.y,
          particle.position.z,
        ]);
        trailGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

        const trailMat = new THREE.LineBasicMaterial({
          color: color.getHex(),
          transparent: true,
          opacity: (1 - particle.progress) * 0.3,
        });

        const trail = new THREE.Line(trailGeo, trailMat);
        groupRef.current!.add(trail);
      }
    });
  });

  return <group ref={groupRef} />;
}
