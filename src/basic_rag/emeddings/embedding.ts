import { Ollama } from "ollama";

import type {
  DocumentChunk
} from "../chunking/chunkDocuments.ts";

const ollama = new Ollama({
  host: "http://localhost:11434"
});

export const EMBEDDING_MODEL =
  "qwen3-embedding:0.6b";

export const EMBEDDING_DIMENSIONS = 1024;


export type EmbeddedChunk = DocumentChunk & {
  embedding: number[];
};

export async function generateEmbeddings<
  T extends DocumentChunk
>(
  chunks: T[],
  batchSize = 8
): Promise<(T & { embedding: number[] })[]> {

  if (!Number.isInteger(batchSize) || batchSize <= 0) {
    throw new Error("Invalid batch size");
  }

  const embeddedChunks: (T & {
    embedding: number[];
  })[] = [];

  for (
    let i = 0;
    i < chunks.length;
    i += batchSize
  ) {

    const batch = chunks.slice(
      i,
      i + batchSize
    );

    const texts = batch.map(
      (chunk) => chunk.pageContent
    );

    const response = await ollama.embed({
      model: EMBEDDING_MODEL,
      input: texts,
      truncate: false,
      
    });

    if (
      response.embeddings.length !== batch.length
    ) {
      throw new Error("Embedding count mismatch");
    }

    for (let j = 0; j < batch.length; j++) {

      const embedding = response.embeddings[j];

      if (
        !embedding ||
        embedding.length !== EMBEDDING_DIMENSIONS
      ) {
        throw new Error(
          "Invalid embedding dimensions"
        );
      }

      embeddedChunks.push({
        ...batch[j],
        embedding
      });
    }

    console.log(
      `Embedded ${embeddedChunks.length}/${chunks.length} chunks`
    );
  }

  return embeddedChunks;
}
