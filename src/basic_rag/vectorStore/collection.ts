import {
  qdrantClient,
  COLLECTION_NAME
} from "./qdrantClient.ts";

import {
  EMBEDDING_DIMENSIONS
} from "../emeddings/embedding.ts";

export async function createCollection() {

  const response =
    await qdrantClient.getCollections();

  const exists = response.collections.some(
    (collection) =>
      collection.name === COLLECTION_NAME
  );

  if (exists) {
    console.log(
      `Collection ${COLLECTION_NAME} already exists`
    );

    return;
  }

  await qdrantClient.createCollection(
    COLLECTION_NAME,
    {
      vectors: {
        size: EMBEDDING_DIMENSIONS,
        distance: "Cosine"
      }
    }
  );

  console.log(
    `Collection ${COLLECTION_NAME} created successfully`
  );
}