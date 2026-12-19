import { generateQueryEmbedding } from "../retrieval/query.ts";
import { reciprocalRankFusion } from "./rrf.ts";
import { searchSimilarChunks } from "./search.ts";
import type { SearchResult } from "./search.ts";
import { searchSparseChunks } from "./sparseSearch.ts";

const MIN_CANDIDATES_PER_RETRIEVER = 2;

export async function searchHybridChunks(
  cleanedQuery: string,
  topK = 5,
  scoreThreshold?: number
): Promise<SearchResult[]> {
  if (!Number.isInteger(topK) || topK <= 0) {
    throw new Error("Invalid topK value");
  }

  // Give both rankings room to contribute before selecting the final context.
  const candidateLimit = Math.max(MIN_CANDIDATES_PER_RETRIEVER, topK);
  const [dense, sparse] = await Promise.all([
    generateQueryEmbedding(cleanedQuery).then((embedding) =>
      searchSimilarChunks(embedding, candidateLimit, scoreThreshold)
    ),
    // The original query preserves identifiers and operators an LLM may rewrite.
    searchSparseChunks(cleanedQuery, candidateLimit)
  ]);

    return reciprocalRankFusion([dense, sparse], topK);
}
