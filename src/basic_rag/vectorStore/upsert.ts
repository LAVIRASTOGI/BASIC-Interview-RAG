import { v5 as uuidv5 } from "uuid";

import {
  qdrantClient,
  COLLECTION_NAME
} from "./qdrantClient.ts";

import {
  EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS
} from "../emeddings/embedding.ts";

import type {
  EmbeddedChunk
} from "../emeddings/embedding.ts";;

export async function upsertChunks(
  chunks: EmbeddedChunk[],
  batchSize = 100
): Promise<void> {

  if (!Number.isInteger(batchSize) || batchSize <= 0) {
    throw new Error("Invalid batch size");
  }

  for (
    let i = 0;
    i < chunks.length;
    i += batchSize
  ) {

    // Step 1: Create a batch
    const batch = chunks.slice(
      i,
      i + batchSize
    );

    // Step 2: Convert chunks into Qdrant points
    const points = batch.map((chunk) => {

      if (
        chunk.embedding.length !== EMBEDDING_DIMENSIONS
      ) {
        throw new Error(
          `Invalid embedding dimensions: ${chunk.id}`
        );
      }

      return {
        id: uuidv5(chunk.id, uuidv5.URL),

        vector: chunk.embedding,

        payload: {
          chunkId: chunk.id,
          pageContent: chunk.pageContent,
          metadata: chunk.metadata,
          embeddingModel: EMBEDDING_MODEL
        }
      };

    });

    // Step 3: Store points in Qdrant
    await qdrantClient.upsert(
      COLLECTION_NAME,
      {
        wait: true,
        points
      }
    );

    console.log(
      `Stored ${Math.min(
        i + batch.length,
        chunks.length
      )}/${chunks.length} chunks`
    );
  }

  console.log("All chunks stored successfully");
}