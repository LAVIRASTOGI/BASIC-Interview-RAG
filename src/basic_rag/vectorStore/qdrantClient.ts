import "dotenv/config";

import { QdrantClient } from "@qdrant/js-client-rest";

const host = process.env.QDRANT_HOST;

const apiKey = process.env.QDRANT_API_KEY;

if (!host || !apiKey) {
  throw new Error(
    "Missing QDRANT_HOST or QDRANT_API_KEY"
  );
}

export const qdrantClient = new QdrantClient({
  url: host,
  apiKey: apiKey
});

export const COLLECTION_NAME =
  process.env.QDRANT_COLLECTION ||
  "interview_knowledge";