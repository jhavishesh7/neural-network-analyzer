/**
 * Signal Propagation Engine
 * Creates animated energy flows through neural network connections
 */

export interface SignalParticle {
  id: string;
  fromLayer: number;
  fromNeuron: number;
  toLayer: number;
  toNeuron: number;
  progress: number; // 0-1, along connection
  speed: number; // particles per second
  color: string;
  intensity: number; // 0-1
  createdAt: number;
  lifetime: number; // ms
}

export interface ConnectionSignal {
  fromLayer: number;
  fromNeuron: number;
  toLayer: number;
  toNeuron: number;
  activation: number; // 0-1, based on neuron activation
  weight: number; // connection strength
  glowIntensity: number; // animated glow
}

export class SignalPropagationEngine {
  private particles: Map<string, SignalParticle> = new Map();
  private connections: Map<string, ConnectionSignal> = new Map();
  private particleCounter = 0;
  private lastUpdate = 0;

  /**
   * Add a signal particle to the visualization
   */
  addSignal(
    fromLayer: number,
    fromNeuron: number,
    toLayer: number,
    toNeuron: number,
    activation: number,
    speed: number = 3 // particles per second
  ): SignalParticle {
    const id = `particle-${this.particleCounter++}`;

    // Color based on activation
    const color = this.getActivationColor(activation);

    const particle: SignalParticle = {
      id,
      fromLayer,
      fromNeuron,
      toLayer,
      toNeuron,
      progress: 0,
      speed,
      color,
      intensity: activation,
      createdAt: Date.now(),
      lifetime: 1500, // 1.5 seconds
    };

    this.particles.set(id, particle);
    return particle;
  }

  /**
   * Update all particles, returns ones to remove
   */
  update(deltaTime: number): string[] {
    const now = Date.now();
    const toRemove: string[] = [];

    this.particles.forEach((particle, id) => {
      // Progress along connection
      const elapsed = now - particle.createdAt;
      particle.progress = Math.min(
        1,
        (elapsed / particle.lifetime) * particle.speed
      );

      // Fade out near end
      if (particle.progress > 0.8) {
        particle.intensity *= 0.9;
      }

      if (particle.progress >= 1 || elapsed > particle.lifetime) {
        toRemove.push(id);
      }
    });

    toRemove.forEach((id) => this.particles.delete(id));
    this.lastUpdate = now;

    return toRemove;
  }

  /**
   * Bulk update connections with activation levels
   */
  updateConnections(
    connections: Array<{
      from: [number, number];
      to: [number, number];
      activation: number;
      weight: number;
    }>
  ): void {
    this.connections.clear();

    connections.forEach(({ from, to, activation, weight }) => {
      const key = `${from[0]}-${from[1]}-${to[0]}-${to[1]}`;
      this.connections.set(key, {
        fromLayer: from[0],
        fromNeuron: from[1],
        toLayer: to[0],
        toNeuron: to[1],
        activation,
        weight,
        glowIntensity: this.computeGlowIntensity(activation, weight),
      });
    });
  }

  /**
   * Get all particles
   */
  getParticles(): SignalParticle[] {
    return Array.from(this.particles.values());
  }

  /**
   * Get all connections
   */
  getConnections(): ConnectionSignal[] {
    return Array.from(this.connections.values());
  }

  /**
   * Clear all particles
   */
  clear(): void {
    this.particles.clear();
    this.connections.clear();
  }

  /**
   * Create burst animation on a connection
   */
  burst(
    fromLayer: number,
    fromNeuron: number,
    toLayer: number,
    toNeuron: number,
    activation: number,
    particleCount: number = 5
  ): SignalParticle[] {
    const created: SignalParticle[] = [];

    for (let i = 0; i < particleCount; i++) {
      // Stagger the particles
      const particle = this.addSignal(
        fromLayer,
        fromNeuron,
        toLayer,
        toNeuron,
        activation,
        2 + Math.random() * 2
      );

      // Random delay
      particle.createdAt = Date.now() - (Math.random() * 200);

      created.push(particle);
    }

    return created;
  }

  /**
   * Get color based on activation value
   */
  private getActivationColor(activation: number): string {
    // Cyan for positive/high activation
    if (activation > 0.5) {
      return `hsl(180, 100%, ${50 + activation * 10}%)`;
    }
    // Red for negative/low activation
    return `hsl(0, 100%, ${40 + (1 - activation) * 20}%)`;
  }

  /**
   * Compute glow intensity based on activation and weight
   */
  private computeGlowIntensity(activation: number, weight: number): number {
    // Pulsate based on activation
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.003);
    return activation * Math.abs(weight) * pulse;
  }

  /**
   * Generate spark trail effect
   */
  generateSparkTrail(
    fromLayer: number,
    fromNeuron: number,
    toLayer: number,
    toNeuron: number,
    sparkCount: number = 10
  ): SignalParticle[] {
    const sparks: SignalParticle[] = [];

    for (let i = 0; i < sparkCount; i++) {
      const particle = this.addSignal(
        fromLayer,
        fromNeuron,
        toLayer,
        toNeuron,
        0.3 + Math.random() * 0.4,
        1 + Math.random() * 3
      );

      particle.createdAt = Date.now() - ((i / sparkCount) * 300);
      sparks.push(particle);
    }

    return sparks;
  }
}

export function createSignalPropagationEngine(): SignalPropagationEngine {
  return new SignalPropagationEngine();
}
