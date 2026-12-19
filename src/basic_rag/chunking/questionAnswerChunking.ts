import {
  recursiveChunking
} from "./recursiveChunking.ts";

export interface QuestionChunk {
  text: string;
  start: number;
  end: number;

  question?: string;

  strategy:
    | "question-answer"
    | "question-answer-recursive"
    | "recursive";
}

const QUESTION_PATTERN =
  /^[ \t]*(?:(?:Q(?:uestion)?[ \t]*\d*)[.):\-][ \t]*\S.*|\d+[.):][ \t]+(?:What|Why|How|When|Where|Which|Who|Explain|Describe|Compare|Differentiate|Define|Discuss|Write|Implement|Can|Is|Does|Do|Should)\b.*)/gim;

export function questionAnswerChunking(
  text: string,
  chunkSize = 1500,
  chunkOverlap = 200
): QuestionChunk[] {

  const matches = [
    ...text.matchAll(QUESTION_PATTERN)
  ];

  const chunks: QuestionChunk[] = [];

  // No question boundaries detected
  if (matches.length === 0) {

    return recursiveChunking(
      text,
      chunkSize,
      chunkOverlap
    ).map((chunk) => ({
      ...chunk,
      strategy: "recursive"
    }));
  }

  // Preserve content before the first question
  const firstStart = matches[0].index!;

  if (firstStart > 0) {

    const introduction = text.slice(0, firstStart);

    for (const chunk of recursiveChunking(
      introduction,
      chunkSize,
      chunkOverlap
    )) {

      chunks.push({
        ...chunk,
        strategy: "recursive"
      });
    }
  }

  for (let i = 0; i < matches.length; i++) {

    const start = matches[i].index!;

    const end =
      matches[i + 1]?.index ?? text.length;

    const question = matches[i][0].trim();

    const block = text.slice(start, end);

    // Case 1: Complete Q&A fits in one chunk
    if (block.length <= chunkSize) {

      chunks.push({
        text: block,
        start,
        end,
        question,
        strategy: "question-answer"
      });

      continue;
    }

    // Case 2: Long question and answer
    const answerStart =
      start + matches[i][0].length;

    const answer = text.slice(answerStart, end);

    const prefix = question + "\n\n";

    const answerChunkSize =
      chunkSize - prefix.length;

    // If question itself is extremely long,
    // use normal recursive splitting
    if (answerChunkSize < 100) {

      for (const part of recursiveChunking(
        block,
        chunkSize,
        chunkOverlap
      )) {

        chunks.push({
          text: part.text,
          start: start + part.start,
          end: start + part.end,
          question,
          strategy: "question-answer-recursive"
        });
      }

      continue;
    }

    const answerOverlap = Math.min(
      chunkOverlap,
      Math.floor(answerChunkSize * 0.2)
    );

    const answerChunks = recursiveChunking(
      answer,
      answerChunkSize,
      answerOverlap
    );

    for (const part of answerChunks) {

      chunks.push({
        text: prefix + part.text,

        start: answerStart + part.start,

        end: answerStart + part.end,

        question,

        strategy: "question-answer-recursive"
      });
    }
  }

  return chunks;
}