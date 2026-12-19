import { QdrantClient } from "@qdrant/js-client-rest";
import dotenv from "dotenv";
dotenv.config();

const client = new QdrantClient({
    url: process.env.QDRANT_HOST,
    apiKey: process.env.QDRANT_API_KEY,
});

const queryText = "protein dishes";

const results = await client.query("items", {
    query: {
        text: queryText,
        model: "sentence-transformers/all-MiniLM-L6-v2",
    },
    with_payload: true,
    limit: 3,
    // threshold for filtering results based on similarity score
    score_threshold: 0.5,
    
});

for (const result of results.points) {
    console.log(`Item: ${result.payload?.item_name || "N/A"}`);
    console.log(`Score: ${result.score}`);
    console.log(`Description: ${result.payload?.description || "N/A"}`);
    console.log(`Price: ${result.payload?.price || "N/A"}`);
    console.log("---");
}