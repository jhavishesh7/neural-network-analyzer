/**
 * Embedding Engine
 * Generates simulated embeddings for tokens for educational visualization.
 * NOT using real transformers - purely for teaching neural concepts.
 */

export interface Token {
  id: string;
  text: string;
  index: number;
  embedding: number[];
  color: string;
  semanticCluster?: string;
}

export interface EmbeddingConfig {
  dimension: number;
  seed: number;
}

// Semantic word clusters for educational visualization
const SEMANTIC_CLUSTERS: Record<string, string> = {
  // Animals
  cat: "animal",
  dog: "animal",
  bird: "animal",
  fish: "animal",
  elephant: "animal",
  lion: "animal",
  tiger: "animal",
  bear: "animal",
  horse: "animal",
  cow: "animal",
  
  // Actions
  run: "action",
  walk: "action",
  jump: "action",
  swim: "action",
  fly: "action",
  eat: "action",
  sleep: "action",
  sit: "action",
  stand: "action",
  move: "action",
  
  // Objects
  ball: "object",
  box: "object",
  car: "object",
  tree: "object",
  house: "object",
  book: "object",
  cup: "object",
  table: "object",
  chair: "object",
  lamp: "object",
  
  // Descriptors
  big: "descriptor",
  small: "descriptor",
  red: "descriptor",
  blue: "descriptor",
  green: "descriptor",
  fast: "descriptor",
  slow: "descriptor",
  happy: "descriptor",
  sad: "descriptor",
  beautiful: "descriptor",
};

const CLUSTER_COLORS: Record<string, string> = {
  animal: "#ff006e",
  action: "#00d9ff",
  object: "#00ff88",
  descriptor: "#ffd60a",
  punctuation: "#cccccc",
  unknown: "#a0aec0",
};

class SimpleRNG {
  seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }
}

export class EmbeddingEngine {
  dimension: number;
  seed: number;

  constructor(config: EmbeddingConfig) {
    this.dimension = config.dimension;
    this.seed = config.seed;
  }

  /**
   * Generate a deterministic embedding for a token based on hash
   */
  generateEmbedding(text: string, tokenIndex: number): number[] {
    const rng = new SimpleRNG(this.hashToken(text) + tokenIndex * 7919);
    const embedding: number[] = [];

    for (let i = 0; i < this.dimension; i++) {
      // Use box-muller to generate gaussian-like distribution
      const u1 = Math.max(rng.next(), 1e-9);
      const u2 = rng.next();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      embedding.push(z * 0.5); // Scale for stability
    }

    return embedding;
  }

  /**
   * Compute cosine similarity between two embeddings
   */
  cosineSimilarity(a: number[], b: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (normA * normB);
  }

  /**
   * Get semantic cluster for a word
   */
  getSemanticCluster(text: string): string {
    const lower = text.toLowerCase();
    return SEMANTIC_CLUSTERS[lower] ?? "unknown";
  }

  /**
   * Get color for a word based on semantic category
   */
  getTokenColor(text: string): string {
    const cluster = this.getSemanticCluster(text);
    return CLUSTER_COLORS[cluster] ?? CLUSTER_COLORS.unknown;
  }

  /**
   * Hash a string to a deterministic number
   */
  private hashToken(text: string): number {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  /**
   * Create token objects with full metadata
   */
  createTokens(texts: string[]): Token[] {
    return texts.map((text, index) => ({
      id: `token-${index}-${this.hashToken(text)}`,
      text,
      index,
      embedding: this.generateEmbedding(text, index),
      color: this.getTokenColor(text),
      semanticCluster: this.getSemanticCluster(text),
    }));
  }

  /**
   * Generate attention weights between tokens based on semantic similarity
   */
  generateAttentionMatrix(tokens: Token[]): number[][] {
    const n = tokens.length;
    const raw: number[][] = [];

    for (let i = 0; i < n; i++) {
      const row: number[] = [];
      for (let j = 0; j < n; j++) {
        // Position bias: closer tokens attend more strongly
        const positionBias = 1 - Math.abs(i - j) / (n + 1);
        
        // Semantic similarity
        const similarity = this.cosineSimilarity(
          tokens[i].embedding,
          tokens[j].embedding
        );

        // Combined attention score
        const score = similarity * 0.7 + positionBias * 0.3;
        row.push(Math.max(0, score));
      }
      raw.push(row);
    }

    // Softmax normalization per row
    return raw.map((row) => {
      const max = Math.max(...row);
      const exp = row.map((v) => Math.exp(v - max));
      const sum = exp.reduce((a, b) => a + b, 0);
      return exp.map((v) => v / (sum + 1e-9));
    });
  }
}

export function createEmbeddingEngine(
  dimension: number = 64,
  seed: number = 42
): EmbeddingEngine {
  return new EmbeddingEngine({ dimension, seed });
}
