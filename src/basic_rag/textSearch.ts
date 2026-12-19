import { cleanQuery } from "./retrieval/query.ts";
import { searchHybridChunks } from "./vectorStore/hybridSearch.ts";

async function main() {
  const query = process.argv.slice(2).join(" ") || "node handle 100 req same time";
  const results = await searchHybridChunks(cleanQuery(query));

  console.log("Query:", query);
  console.table(results.map(({ chunkId, score, metadata }) => ({
    chunkId,
    score,
    source: metadata.source,
    question: metadata.question
  })));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
