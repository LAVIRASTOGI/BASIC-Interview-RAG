export interface TextChunk {
  text: string;
  start: number;
  end: number;
}

const SEPARATORS = [
  "\n\n",
  "\n",
  " ",
  ""
];

function findSplitPoint(
  text: string,
  maxSize: number,
  separatorIndex = 0,
  minSize = 1
): number {

  if (text.length <= maxSize) {
    return text.length;
  }

  const separator = SEPARATORS[separatorIndex];

  // Final fallback: split by characters
  if (!separator) {
    return maxSize;
  }

  const position = text.lastIndexOf(
    separator,
    maxSize - separator.length
  );

  if (
    position >= 0 &&
    position + separator.length >= minSize
  ) {
    return position + separator.length;
  }

  // Try the next separator recursively
  return findSplitPoint(
    text,
    maxSize,
    separatorIndex + 1,
    minSize
  );
}

export function recursiveChunking(
  text: string,
  chunkSize = 1500,
  chunkOverlap = 200
): TextChunk[] {

  if (
    !Number.isInteger(chunkSize) ||
    !Number.isInteger(chunkOverlap) ||
    chunkSize <= 0 ||
    chunkOverlap < 0 ||
    chunkOverlap >= chunkSize
  ) {
    throw new Error("Invalid chunk configuration");
  }

  const chunks: TextChunk[] = [];

  let start = 0;

  while (start < text.length) {

    const remaining = text.slice(start);

    const splitPoint = findSplitPoint(
      remaining,
      chunkSize,
      0,
      Math.max(
        chunkOverlap + 1,
        Math.ceil(chunkSize * 0.5)
      )
    );

    const end = start + splitPoint;

    const content = text.slice(start, end);

    if (content.trim().length > 0) {
      chunks.push({
        text: content,
        start,
        end
      });
    }

    if (end >= text.length) {
      break;
    }

    start = Math.max(
      start + 1,
      end - chunkOverlap
    );
  }

  return chunks;
}