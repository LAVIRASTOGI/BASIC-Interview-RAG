import { Ollama } from "ollama";

import {
  EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS
} from "../emeddings/embedding.ts"

const ollama = new Ollama({
  host: "http://localhost:11434"
});

// Step 1: Clean the user query
export function cleanQuery(query: string): string {

  const cleaned = query
    .replace(/\r\n?/g, "\n")
    .trim();

  if (!cleaned) {
    throw new Error("Query cannot be empty");
  }

  // Preserve multiline code and formatting
  if (cleaned.includes("\n")) {
    return cleaned;
  }

  return cleaned.replace(/[ \t]+/g, " ");
}

// Step 2: Build the embedding instruction
export function buildEmbeddingInput(
  query: string
): string {

  const instruction =
    "Retrieve relevant technical interview questions, " +
    "explanations and code examples that answer the query.";

  return `Instruct: ${instruction}\nQuery: ${query}`;
}

export async function rewriteQuery(
  query: string
): Promise<string> {

  const cleanedQuery = cleanQuery(query);

  if (/^what(?: is)? js\s*\??$/i.test(cleanedQuery)) {
    return "What is JavaScript?";
  }

  if (/^what(?: is)? rag\s*\??$/i.test(cleanedQuery)) {
    return "What is retrieval-augmented generation (RAG)?";
  }

  const systemPrompt = `
Copyedit the user's technical interview search query.
Fix spelling, grammar, capitalization, and punctuation.
Preserve intent, code, and version numbers.
Expand unambiguous abbreviations and keep the original acronym in parentheses.
Interpret RAG as retrieval-augmented generation in the AI context.
Return only the corrected query in the query field.
`;

  const response = await ollama.chat({
    model: "qwen2.5-coder:7b",

    messages: [
      {
        role: "system",
        content: systemPrompt
      },
      {
        role: "user",
        content: cleanedQuery
      }
    ],

    format: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
      additionalProperties: false
    },

    options: {
      temperature: 0,
      num_predict: 256
    }
  });

  if (response.done_reason === "length") {
    return cleanedQuery;
  }

  try {
    const result: { query?: unknown } | null = JSON.parse(response.message.content);
    return typeof result?.query === "string"
      ? result.query.trim() || cleanedQuery
      : cleanedQuery;
  } catch {
    return cleanedQuery;
  }
}

// Step 3: Generate query embedding
export async function generateQueryEmbedding(
  query: string
): Promise<number[]> {

  const rewrittenQuery = await rewriteQuery(query);
  console.log("Embedding input:", rewrittenQuery);
  const input = buildEmbeddingInput(rewrittenQuery);

  const response = await ollama.embed({
    model: EMBEDDING_MODEL,
    input,
    truncate: false
  });

  const embedding = response.embeddings[0];

  // console.log("Embedding response:", response);

  if (
    !embedding ||
    embedding.length !== EMBEDDING_DIMENSIONS
  ) {
    throw new Error("Invalid query embedding");
  }

  return embedding;
}

