import { cleanQuery } from "./retrieval/query.ts";
import { searchHybridChunks } from "./vectorStore/hybridSearch.ts";

import {
  buildPrompt
} from "./generation/prompt.ts";

import {
  generateAnswer
} from "./generation/llm.ts";

export async function askQuestion(
  query: string,
  topK = 5,
  scoreThreshold?: number
) {

  // Step 1: Clean user query
  const cleanedQuery = cleanQuery(query);

  // Step 2: Retrieve chunks using dense embeddings and sparse BM25.
  // The optional threshold applies to Qdrant's cosine score before rank fusion.
  const results = await searchHybridChunks(
    cleanedQuery,
    topK,
    scoreThreshold
  );

  // Step 3: Handle empty retrieval
  if (results.length === 0) {
    return {
      question: query,

      answer:
        "I could not find relevant information " +
        "in the interview documents.",

      sources: []
    };
  }

  // Step 4: Build augmented prompt
  const {
    systemPrompt,
    userPrompt
  } = buildPrompt(
    cleanedQuery,
    results
  );

  // Step 5: Generate answer
  const answer = await generateAnswer(
    systemPrompt,
    userPrompt
  );

  // Step 6: Prepare source references
  const sources = results.map((result, index) => ({
    sourceId: `S${index + 1}`,

    chunkId: result.chunkId,

    source: result.metadata.source,

    pages: result.metadata.pages,

    question: result.metadata.question,

    score: result.score
  }));

  // Step 7: Return structured response
  return {
    question: query,
    answer,
    sources
  };
}