import { createRequire } from "node:module";
import type { Schemas } from "@qdrant/js-client-rest";
import { COLLECTION_NAME, qdrantClient } from "./qdrantClient.ts";
import { readSearchChunk } from "./search.ts";
import type { SearchChunk, SearchResult } from "./search.ts";

// Wink ships a CommonJS module without TypeScript declarations.
interface Bm25Engine {
  defineConfig(config: { fldWeights: { text: number } }): void;
  definePrepTasks(tasks: [(text: string) => string[]]): void;
  addDoc(document: { text: string }, id: number): void;
  consolidate(): void;
  search(text: string, limit: number): [string | number, number][];
}

const createBm25: () => Bm25Engine = createRequire(import.meta.url)(
  "wink-bm25-text-search"
);
// 
// 20 min
const INDEX_TTL_MS = 20 * 60 * 1000;
const SCROLL_PAGE_SIZE = 256;

interface SparseIndex {
  engine: Bm25Engine;
  chunks: SearchChunk[];
}

let cachedIndex: Promise<SparseIndex> | undefined;
let refreshAfter = 0;

function tokenize(text: string): string[] {
  // Keep technical terms such as $lookup, Node.js, C++, and C# together.
  return text.toLowerCase()
    .match(/[$]?[\p{L}\p{N}_]+(?:[.-][\p{L}\p{N}_]+)*(?:\+\+|#)?/gu) ?? [];
}

async function buildSparseIndex(): Promise<SparseIndex> {
  const engine = createBm25();
  const chunks: SearchChunk[] = [];
  let offset: Schemas["ScrollResult"]["next_page_offset"];

  engine.defineConfig({ fldWeights: { text: 1 } });
  engine.definePrepTasks([tokenize]);

  // Read the existing collection's text and metadata without downloading vectors.
  do {
    const page = await qdrantClient.scroll(COLLECTION_NAME, {
      offset,
      limit: SCROLL_PAGE_SIZE,
      with_payload: ["chunkId", "pageContent", "metadata"],
      with_vector: false
    });

    for (const point of page.points) {
      const chunk = readSearchChunk(point);
      engine.addDoc({ text: chunk.pageContent }, chunks.length);
      chunks.push(chunk);
    }

    offset = page.next_page_offset;
  } while (offset != null);

  // Consolidation computes corpus-wide term weights and makes the index searchable.
  if (chunks.length > 0) {
    engine.consolidate();
  }

  return { engine, chunks };
}

function getSparseIndex(): Promise<SparseIndex> {
  if (!cachedIndex || Date.now() >= refreshAfter) {
    // Concurrent requests share one build. The TTL picks up updates made by ingestion.
    refreshAfter = Number.POSITIVE_INFINITY;
    cachedIndex = buildSparseIndex()
      .then((index) => {
        refreshAfter = Date.now() + INDEX_TTL_MS;
        return index;
      })
      .catch((error: unknown) => {
        cachedIndex = undefined;
        throw error;
      });
  }

  return cachedIndex;
}

export async function searchSparseChunks(
  query: string,
  topK = 5
): Promise<SearchResult[]> {
  if (!Number.isInteger(topK) || topK <= 0) {
    throw new Error("Invalid topK value");
  }

  if (tokenize(query).length === 0) {
    return [];
  }

  const { engine, chunks } = await getSparseIndex();
  if (chunks.length === 0) {
    return [];
  }
   return engine.search(query, topK).map(([id, score]) => ({
    ...chunks[Number(id)],
    score
  }));
}
