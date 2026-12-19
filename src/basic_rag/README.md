# Basic RAG for technical interview documents

This TypeScript pipeline indexes PDF and DOCX interview material and generates answers with source citations. It uses Qdrant embeddings for semantic search and the `wink-bm25-text-search` npm package for keyword search.

## Setup

Run the commands from the repository root. The pipeline was tested with Node.js 26.13.1.

1. Install the project dependencies.

   ```powershell
   npm install
   ```

2. Start Ollama locally at `http://localhost:11434` and pull the models.

   ```powershell
   ollama pull qwen3-embedding:0.6b
   ollama pull qwen2.5-coder:7b
   ```

   The embedding model produces the 1,024-dimensional vectors used for search. The coder model rewrites queries for dense search and generates the final answer.

3. Create a `.env` file at the repository root with your Qdrant connection details.

   ```dotenv
   QDRANT_HOST=https://your-cluster-url
   QDRANT_API_KEY=your-api-key
   QDRANT_COLLECTION=interview_knowledge
   ```

   `QDRANT_COLLECTION` is optional and defaults to `interview_knowledge`. An existing collection must use 1,024-dimensional cosine vectors and contain the chunk payloads produced by this pipeline.

4. Put your PDF and DOCX files in [`src/DOCS`](../DOCS/) and index them.

   ```powershell
   npm run load:docs
   ```

   [`index.ts`](./index.ts) loads and cleans the documents, splits them into chunks with question and page metadata when available, generates embeddings with Ollama, and upserts the chunks to Qdrant. You can skip this step if your collection already contains the documents you want to search.

## Run a query

Run the interactive RAG CLI, enter an interview question, and type `exit` when finished. The CLI prints the generated answer and the retrieved sources.

```powershell
node src/basic_rag/testRag.ts
```

To inspect the retrieved chunks before answer generation, run the search demo. The single quotes keep PowerShell from interpreting `$lookup` as a variable.

```powershell
node src/basic_rag/textSearch.ts '$lookup'
```

## How hybrid retrieval works

1. **Dense search** rewrites the query for embedding, sends it to Ollama, and asks Qdrant for the closest vectors by cosine similarity. It can find related explanations even when the query uses different wording. [Query preparation](./retrieval/query.ts) and [dense search](./vectorStore/search.ts)
2. **Sparse search** sends the cleaned original query to Wink BM25. The same tokenizer processes both documents and queries, so terms like `$lookup`, `Node.js`, and `C++` stay intact. Wink reads chunk text and metadata from Qdrant in pages and builds an in-memory index. [Sparse search](./vectorStore/sparseSearch.ts)
3. **Rank fusion** runs the two searches in parallel and combines their rankings. Each result contributes `1 / (60 + rank)` with ranks starting at 1. If a chunk appears in both lists, its contributions are added and it appears once, keyed by `chunkId`. Each retriever requests up to `max(2, topK)` candidates before fusion, and the fused list is cut to `topK`. [Hybrid search](./vectorStore/hybridSearch.ts) and [Reciprocal Rank Fusion](./vectorStore/rrf.ts)
4. **Answer generation** passes the selected chunks to Ollama with source labels such as `[S1]`. The response includes the answer and its source metadata. [RAG entry point](./rag.ts) and [prompt construction](./generation/prompt.ts)

Hybrid results report the fused rank score. If you pass a `scoreThreshold` to `askQuestion()`, it applies only to Qdrant’s cosine scores before fusion.

### How Wink IDs map to chunks

When building the index, the code gives Wink the current length of the `chunks` array as the document ID, then appends the chunk.

```ts
engine.addDoc({ text: chunk.pageContent }, chunks.length);
chunks.push(chunk);
```

If Wink returns `["2", 8.4]`, `chunks[Number(id)]` reads the third chunk, at array index `2`. Spreading that object copies the original Qdrant point ID, `chunkId`, text, and metadata into the sparse result. The `score` field holds the BM25 score at this stage.

### When the index refreshes

Each process builds its own Wink index on the first sparse search. Following queries reuse it in memory. The first sparse search after the 20-minute cache window rebuilds the index from Qdrant. If you add documents while the interactive CLI is open, restart it to refresh the Wink index on the next query.
