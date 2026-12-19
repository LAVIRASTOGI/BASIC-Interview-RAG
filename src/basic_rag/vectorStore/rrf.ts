import type { SearchResult } from "./search.ts";

const RRF_RANK_CONSTANT = 60;

export function reciprocalRankFusion(
  rankings: ReadonlyArray<readonly SearchResult[]>,
  topK: number
): SearchResult[] {
  const fused = new Map<string, SearchResult>();

  for (const ranking of rankings) {
    const seen = new Set<string>();
    let rank = 0;

    for (const result of ranking) {
      if (seen.has(result.chunkId)) {
        continue;
      }
      seen.add(result.chunkId);
      rank += 1;

      // Each retriever contributes by rank because cosine and BM25 use different scales.
      const contribution = 1 / (RRF_RANK_CONSTANT + rank);
      const existing = fused.get(result.chunkId);
      if (existing) {
        existing.score += contribution;
      } else {
        fused.set(result.chunkId, { ...result, score: contribution });
      }
    }
  }

  return [...fused.values()]
    .sort((left, right) => right.score - left.score)
    .slice(0, topK);
}
