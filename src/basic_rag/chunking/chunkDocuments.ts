import { createHash } from "node:crypto";

import type {
  EnrichedDocument
} from "../enrichMetadata.ts";

import {
  groupDocuments
} from "./groupDocuments.ts";

import {
  questionAnswerChunking
} from "./questionAnswerChunking.ts";

import type {
  QuestionChunk
} from "./questionAnswerChunking.ts";

export interface DocumentChunk {
  id: string;

  pageContent: string;

  metadata: Omit<
    EnrichedDocument["metadata"],
    "page"
  > & {
    chunkIndex: number;
    chunkSize: number;
    chunkStrategy: QuestionChunk["strategy"];

    question?: string;

    pages: number[];
    questionPage?: number;

    start: number;
    end: number;
  };
}

export function chunkDocuments(
  documents: EnrichedDocument[],
  chunkSize = 1500,
  chunkOverlap = 200
): DocumentChunk[] {

  // Validate the configuration
  if (
    !Number.isInteger(chunkSize) ||
    !Number.isInteger(chunkOverlap) ||
    chunkSize <= 0 ||
    chunkOverlap < 0 ||
    chunkOverlap >= chunkSize
  ) {
    throw new Error("Invalid chunk configuration");
  }

  // Combine PDF pages
  const groupedDocuments = groupDocuments(documents);

  const allChunks: DocumentChunk[] = [];

  for (const document of groupedDocuments) {

    const chunks = questionAnswerChunking(
      document.pageContent,
      chunkSize,
      chunkOverlap
    );

    const questionMatches = [
      ...document.pageContent.matchAll(
        /^[ \t]*(?:(?:Q(?:uestion)?[ \t]*\d*)[.):\-][ \t]*\S.*|\d+[.):][ \t]+(?:What|Why|How|When|Where|Which|Who|Explain|Describe|Compare|Differentiate|Define|Discuss|Write|Implement|Can|Is|Does|Do|Should)\b.*)/gim
      )
    ];

    chunks.forEach((chunk, index) => {

      // Find pages containing the chunk's source text
      const pages = document.pageRanges
        .filter(
          (range) =>
            chunk.start < range.end &&
            chunk.end > range.start
        )
        .map((range) => range.page);

      // Find the page of the original question
      const questionMatch = chunk.question
        ? questionMatches
            .filter(
              (match) =>
                match.index! <= chunk.start
            )
            .at(-1)
        : undefined;

      const questionPage = questionMatch
        ? document.pageRanges.find(
            (range) =>
              questionMatch.index! >= range.start &&
              questionMatch.index! < range.end
          )?.page
        : undefined;

      const id = createHash("sha256")
        .update(JSON.stringify([
          document.metadata.documentId,
          chunk.start,
          chunk.end,
          chunk.strategy,
          chunkSize,
          chunkOverlap,
          index
        ]))
        .digest("hex");

      allChunks.push({
        id,

        pageContent: chunk.text,

        metadata: {
          ...document.metadata,

          chunkIndex: index,

          chunkSize: chunk.text.length,

          chunkStrategy: chunk.strategy,

          question: chunk.question,

          pages,

          questionPage,

          start: chunk.start,

          end: chunk.end
        }
      });
    });
  }

  return allChunks;
}