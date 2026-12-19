# RAG pipeline

For the interview-document pipeline, see the [Basic RAG setup and retrieval guide](src/basic_rag/README.md).

TypeScript pipeline that talks to a [Qdrant](https://qdrant.tech/) vector database.

## 1. Create a Qdrant Cloud account

1. Open [https://cloud.qdrant.io](https://cloud.qdrant.io) and sign up (or log in).
2. Complete the onboarding so you can access the cluster dashboard.

## 2. Create a cluster

1. In the Qdrant Cloud console, go to **Clusters** → **Create**.
2. Pick a provider, region, and cluster size (the free/dev cluster is enough to start).
3. Wait until the cluster status is **Healthy**.
4. Open the cluster and copy:
   - **Cluster URL** (looks like `https://xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx.<region>.aws.cloud.qdrant.io`)
   - **API key** from **API Keys** (create one if none exists)

Do not commit the API key.

## 3. Set up this project

```bash
git clone <this-repo-url>
cd rag-pipeline
npm install
```

Requires Node.js 18+ (or any current LTS).

### Packages installed

`npm install` pulls everything from `package.json`. These were added as:

```bash
npm install @qdrant/js-client-rest
npm install dotenv
npm install --save-dev @types/node
```

| Package | Type | Why |
|---|---|---|
| `@qdrant/js-client-rest` | dependency | Official Qdrant REST client (`QdrantClient` in `src/indexing.ts`) |
| `dotenv` | dependency | Loads `QDRANT_HOST` and `QDRANT_API_KEY` from `.env` into `process.env` |
| `@types/node` | devDependency | TypeScript types for Node globals like `process` |

## 4. Create the `.env` file

In the project root, create `.env` (it is gitignored):

```env
QDRANT_HOST="https://YOUR-CLUSTER-ID.REGION.aws.cloud.qdrant.io"
QDRANT_API_KEY="your-qdrant-api-key"
```

| Variable | Where to get it |
|---|---|
| `QDRANT_HOST` | Cluster URL in Qdrant Cloud |
| `QDRANT_API_KEY` | API Keys tab on that cluster |

`src/indexing.ts` reads these as `process.env.QDRANT_HOST` and `process.env.QDRANT_API_KEY`.

## 5. Index menu items (`src/indexing.ts`)

This script writes restaurant menu data into Qdrant so you can search it later by meaning, not just keywords.

What it does:

1. Connects to your cluster with `QDRANT_HOST` and `QDRANT_API_KEY`.
2. Creates a collection named `items` with **384-dimensional Cosine** vectors (matches `sentence-transformers/all-MiniLM-L6-v2`).
3. Builds one point per menu row: name, description, price, category.
4. Sets each point’s vector from `item_name + description` using that MiniLM model (Qdrant Cloud inference).
5. **Upserts** the points into `items` (insert if new, update if the id already exists).

Run it:

```bash
  node .\src\indexing.ts
```
