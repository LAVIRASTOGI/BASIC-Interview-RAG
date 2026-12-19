import { loadDocuments }
  from "./loadDocuments.ts";

import { cleanDocuments }
  from "./cleanDocuments.ts";

import { enrichMetadata }
  from "./enrichMetadata.ts";

import { chunkDocuments }
  from "./chunking/chunkDocuments.ts";
import { generateEmbeddings } from "./emeddings/embedding.ts";
import { createCollection } from "./vectorStore/collection.ts";
import { upsertChunks } from "./vectorStore/upsert.ts";


const BATCH_SIZE = 20;
async function main() {

  // Step 1: Document loading
  const documents = await loadDocuments();

  // Step 2: Text cleaning
  const cleanedDocuments =
    cleanDocuments(documents);

  // Step 3: Metadata enrichment
  const enrichedDocuments =
    enrichMetadata(cleanedDocuments);

  // Step 4: Question-answer chunking
  const chunks = chunkDocuments(
    enrichedDocuments,
    1500,
    200
  );

  // console.log("Loaded:", documents.length);

  // console.log("Cleaned:", cleanedDocuments.length);

  console.log("Enriched:", enrichedDocuments.length);

  console.log("Total chunks:", chunks.length);

  // // Inspect first 5 chunks
  // for (const chunk of chunks.slice(10, 14)) {

  //   console.log("--------------------------");

  //   console.log("Question:", chunk.metadata.question);

  //   console.log("Source:", chunk.metadata);

  //   console.log("Pages:", chunk.metadata.pages);

  //   console.log("Strategy:", chunk.metadata.chunkStrategy);

  //   console.log("Size:", chunk.metadata.chunkSize);

  //   console.log("Content:", chunk.pageContent);
  // }

  // const statistics = chunks.reduce<Record<string, number>>(
  //   (result, chunk) => {

  //     const strategy = chunk.metadata.chunkStrategy;

  //     result[strategy] =
  //       (result[strategy] ?? 0) + 1;

  //     return result;
  //   },
  //   {}
  // );

  // console.table(statistics);

  //   const oversizedChunks = chunks.filter(
  //   chunk => chunk.pageContent.length > 1500
  // );

  // console.log(
  //   "Oversized chunks:",
  //   oversizedChunks.length
  // );


  // Step 4: Generate embeddings using Ollama
  const embeddedChunks = await generateEmbeddings(
    chunks,
    BATCH_SIZE
  );
  console.log("Total chunks:", chunks.length);

  console.log(
    "Total embedded chunks:",
    embeddedChunks.length
  );

  // if (embeddedChunks.length > 0) {

  //   console.log({
  //     id: embeddedChunks[0].id,
  //     pageContent: embeddedChunks[0].pageContent,
  //     metadata: embeddedChunks[0].metadata,
  //     dimensions: embeddedChunks[0].embedding.length,
  //     embeddingPreview:
  //       embeddedChunks[0].embedding.slice(0, 5)
  //   });
  // }

  // Step 5: Store embeddings in Qdrant
  // (Implementation for storing in Qdrant goes here) 
  // Step 5: Create Qdrant collection

  await createCollection();
  await upsertChunks(embeddedChunks);
}

main().catch(console.error);


