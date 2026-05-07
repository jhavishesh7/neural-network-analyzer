import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useNN } from "@/store/nnStore";

export function CinematicCamera() {
  const { camera } = useThree();
  const cameraAutoFocus = useNN((s) => s.cameraAutoFocus);
  const cameraFocusNeuron = useNN((s) => s.cameraFocusNeuron);
  const activations = useNN((s) => s.activations);
  const layerSizes = useNN((s) => s.layerSizes);
  const phase = useNN((s) => s.phase);

  useEffect(() => {
    if (!cameraAutoFocus) return;

    const animateCamera = () => {
      let targetPos = new THREE.Vector3(0, 2, 14);
      let targetLookAt = new THREE.Vector3(0, 0, 0);

      if (cameraFocusNeuron) {
        // Focus on specific neuron
        const { layer, index } = cameraFocusNeuron;
        const layerCount = layerSizes.length;
        const x = (layer - (layerCount - 1) / 2) * 4;
        const y = (index - (layerSizes[layer] - 1) / 2) * (8 / layerSizes[layer]);

        targetLookAt = new THREE.Vector3(x, y, 0);
        targetPos = new THREE.Vector3(x + 3, y + 2, 8);
      } else if (phase === "attention" && layerSizes.length > 2) {
        // Focus on middle layers during attention
        const midLayer = Math.floor(layerSizes.length / 2);
        const layerCount = layerSizes.length;
        const x = (midLayer - (layerCount - 1) / 2) * 4;

        targetLookAt = new THREE.Vector3(x, 0, 0);
        targetPos = new THREE.Vector3(x, 2, 12);
      } else {
        // Find most active region
        let maxActivation = 0;
        let mostActiveLayer = 0;
        let mostActiveNeuron = 0;

        activations.forEach((layer, l) => {
          layer.forEach((act, n) => {
            if (Math.abs(act) > maxActivation) {
              maxActivation = Math.abs(act);
              mostActiveLayer = l;
              mostActiveNeuron = n;
            }
          });
        });

        if (maxActivation > 0.3) {
          const layerCount = layerSizes.length;
          const x =
            (mostActiveLayer - (layerCount - 1) / 2) * 4;
          const y =
            (mostActiveNeuron - (layerSizes[mostActiveLayer] - 1) / 2) *
            (8 / layerSizes[mostActiveLayer]);

          targetLookAt = new THREE.Vector3(x, y, 0);
          
          // Orbit around the active neuron
          const angle = Date.now() * 0.0002;
          targetPos = new THREE.Vector3(
            x + Math.cos(angle) * 6,
            y + 2 + Math.sin(angle * 0.7) * 2,
            6 + Math.sin(angle * 0.5) * 3
          );
        }
      }

      // Smooth camera interpolation
      camera.position.lerp(targetPos, 0.02);

      const currentLookAt = new THREE.Vector3();
      camera.getWorldDirection(currentLookAt);
      const targetDirection = targetLookAt.clone().sub(camera.position).normalize();
      currentLookAt.lerp(targetDirection, 0.01);

      const newLookAt = camera.position.clone().add(currentLookAt);
      camera.lookAt(newLookAt);

      requestAnimationFrame(animateCamera);
    };

    const id = requestAnimationFrame(animateCamera);
    return () => cancelAnimationFrame(id);
  }, [
    camera,
    cameraAutoFocus,
    cameraFocusNeuron,
    activations,
    layerSizes,
    phase,
  ]);

  return null;
}
