import { QdrantClient } from "@qdrant/js-client-rest";

import {
    AutoTokenizer,
    CLIPTextModelWithProjection
} from "@huggingface/transformers";

import dotenv from "dotenv";

dotenv.config();

const client = new QdrantClient({
    url: process.env.QDRANT_HOST,
    apiKey: process.env.QDRANT_API_KEY,
});

// 1. Select embedding model
const modelName = "Xenova/clip-vit-base-patch32";

// 2. Load tokenizer
const tokenizer = await AutoTokenizer.from_pretrained(
    modelName
);

// 3. Load embedding model
const model = await CLIPTextModelWithProjection
    .from_pretrained(modelName, {
        dtype: "fp32",
        device: "cpu",
    });

// 4. User query
const queryText = "A product image of laptop bag";

// 5. Convert text into tokens
const inputs = tokenizer(queryText, {
    padding: true,
    truncation: true,
});

// 6. Generate embeddings
const { text_embeds } = await model(inputs);

// 7. Convert tensor into array
const queryVector = Array.from(
    text_embeds.data
) as number[];

console.log("Vector dimensions:", queryVector.length);

// 8. Search Qdrant using the vector
const products = await client.query("products", {
    query: queryVector,
    with_payload: true,
    limit: 10,
    score_threshold: 0.3,
});

// 9. Display results
products.points.forEach((point, index) => {
    console.log({
        rank: index + 1,
        name: point.payload?.name,
        score: point.score,
        brand: point.payload?.brand,
        category: point.payload?.product_type,
        image: point.payload?.image_url,
        country: point.payload?.country,
        itemId: point.payload?.item_id,
    });
});