/**
 * Tokenization Engine
 * Breaks text into tokens for visualization and embedding generation.
 */

export interface TokenizeOptions {
  lowercase?: boolean;
  splitOnPunctuation?: boolean;
  includeWhitespace?: boolean;
}

export interface SimpleToken {
  text: string;
  type: "word" | "punctuation" | "whitespace" | "number";
  position: number;
}

export class TokenizationEngine {
  /**
   * Simple word-level tokenization
   * Splits on whitespace and common punctuation
   */
  static tokenize(
    text: string,
    options: TokenizeOptions = {}
  ): SimpleToken[] {
    const {
      lowercase = true,
      splitOnPunctuation = true,
      includeWhitespace = false,
    } = options;

    if (!text || text.trim().length === 0) {
      return [];
    }

    let cleaned = text;
    if (lowercase) {
      cleaned = cleaned.toLowerCase();
    }

    const tokens: SimpleToken[] = [];
    let currentToken = "";
    let position = 0;

    for (let i = 0; i < cleaned.length; i++) {
      const char = cleaned[i];
      const isWhitespace = /\s/.test(char);
      const isPunctuation = /[.,!?;:"'-]/.test(char);
      const isLetter = /[a-z0-9]/.test(char);

      if (isWhitespace) {
        if (currentToken) {
          tokens.push({
            text: currentToken,
            type: getTokenType(currentToken),
            position,
          });
          currentToken = "";
        }
        if (includeWhitespace) {
          tokens.push({
            text: char,
            type: "whitespace",
            position: i,
          });
        }
      } else if (splitOnPunctuation && isPunctuation) {
        if (currentToken) {
          tokens.push({
            text: currentToken,
            type: getTokenType(currentToken),
            position,
          });
          currentToken = "";
        }
        tokens.push({
          text: char,
          type: "punctuation",
          position: i,
        });
      } else if (isLetter) {
        if (!currentToken) {
          position = i;
        }
        currentToken += char;
      } else {
        if (currentToken) {
          tokens.push({
            text: currentToken,
            type: getTokenType(currentToken),
            position,
          });
          currentToken = "";
        }
        if (!isWhitespace) {
          position = i;
          currentToken = char;
        }
      }
    }

    if (currentToken) {
      tokens.push({
        text: currentToken,
        type: getTokenType(currentToken),
        position,
      });
    }

    return tokens;
  }

  /**
   * Subword tokenization (simplified BPE-like)
   * Splits long words into reasonable chunks
   */
  static subwordTokenize(text: string, maxLength: number = 10): SimpleToken[] {
    const tokens = this.tokenize(text);
    const result: SimpleToken[] = [];

    tokens.forEach((token) => {
      if (token.type === "word" && token.text.length > maxLength) {
        // Split into overlapping subwords
        const subwords = this.splitIntoSubwords(token.text, maxLength);
        subwords.forEach((sw, idx) => {
          result.push({
            text: sw,
            type: "word",
            position: token.position + idx * (maxLength - 2),
          });
        });
      } else {
        result.push(token);
      }
    });

    return result;
  }

  /**
   * Split a word into subword chunks
   */
  private static splitIntoSubwords(word: string, maxLength: number): string[] {
    if (word.length <= maxLength) {
      return [word];
    }

    const subwords: string[] = [];
    let i = 0;

    while (i < word.length) {
      const chunk = word.substring(i, i + maxLength);
      subwords.push(chunk);
      i += maxLength - 2; // Overlap of 2 chars
    }

    return subwords;
  }

  /**
   * Get token statistics
   */
  static getStats(tokens: SimpleToken[]): {
    wordCount: number;
    uniqueWords: number;
    punctuationCount: number;
    avgWordLength: number;
  } {
    const words = tokens.filter((t) => t.type === "word");
    const uniqueWords = new Set(words.map((w) => w.text)).size;
    const punctuation = tokens.filter((t) => t.type === "punctuation");

    const totalLength = words.reduce((sum, w) => sum + w.text.length, 0);
    const avgLength = words.length > 0 ? totalLength / words.length : 0;

    return {
      wordCount: words.length,
      uniqueWords,
      punctuationCount: punctuation.length,
      avgWordLength: avgLength,
    };
  }

  /**
   * Extract meaningful words (filter common stopwords)
   */
  static extractKeywords(tokens: SimpleToken[]): string[] {
    const stopwords = new Set([
      "the",
      "a",
      "an",
      "and",
      "or",
      "but",
      "in",
      "on",
      "at",
      "to",
      "for",
      "of",
      "is",
      "are",
      "was",
      "were",
      "been",
      "be",
      "have",
      "has",
      "had",
      "do",
      "does",
      "did",
      "will",
      "would",
      "could",
      "should",
      "may",
      "might",
      "must",
      "can",
      "i",
      "you",
      "he",
      "she",
      "it",
      "we",
      "they",
    ]);

    return tokens
      .filter((t) => t.type === "word" && !stopwords.has(t.text))
      .map((t) => t.text);
  }
}

function getTokenType(text: string): "word" | "punctuation" | "number" {
  if (/^\d+$/.test(text)) {
    return "number";
  }
  if (/^[a-z]+$/i.test(text)) {
    return "word";
  }
  return "punctuation";
}

export default TokenizationEngine;
