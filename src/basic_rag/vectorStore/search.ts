import {
  qdrantClient,
  COLLECTION_NAME
} from "./qdrantClient.ts";

import {
  EMBEDDING_DIMENSIONS
} from "../emeddings/embedding.ts";

import type {
  EmbeddedChunk
} from "../emeddings/embedding.ts";

export interface SearchChunk {
  id: string | number;
  chunkId: string;
  pageContent: string;
  metadata: EmbeddedChunk["metadata"];
}

export interface SearchResult extends SearchChunk {
  score: number;
}

// Dense and sparse search use the same Qdrant payload and chunk identity.
export function readSearchChunk(point: {
  id: SearchChunk["id"];
  payload?: Record<string, unknown> | null;
}): SearchChunk {
  const { id, payload } = point;
  if (
    !payload ||
    typeof payload.pageContent !== "string" ||
    typeof payload.chunkId !== "string" ||
    !payload.metadata
  ) {
    throw new Error("Invalid point payload");
  }

  return {
    id,
    chunkId: payload.chunkId,
    pageContent: payload.pageContent,
    metadata: payload.metadata as SearchChunk["metadata"]
  };
}

export async function searchSimilarChunks(
  queryEmbedding: number[],
  topK = 5,
  scoreThreshold?: number
): Promise<SearchResult[]> {

  // Step 1: Validate embedding
  if (
    queryEmbedding.length !== EMBEDDING_DIMENSIONS ||
    !queryEmbedding.every(Number.isFinite)
  ) {
    throw new Error("Invalid query embedding");
  }

  if (!Number.isInteger(topK) || topK <= 0) {
    throw new Error("Invalid topK value");
  }

  // Step 2: Search Qdrant
  const response = await qdrantClient.query(
    COLLECTION_NAME,
    {
      query: queryEmbedding,

      limit: topK,

      with_payload: true,

      with_vector: false,

      ...(scoreThreshold !== undefined
        ? { score_threshold: scoreThreshold }
        : {})
    }
  );

  // Step 3: Transform results
  return response.points.map((point) => ({
    ...readSearchChunk(point),
    score: point.score
  }));
}
