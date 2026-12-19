
import { QdrantClient } from "@qdrant/js-client-rest";
import dotenv from "dotenv";
import { menuItems } from "./constants/menuData.js";
dotenv.config();

const client = new QdrantClient({
    url: process.env.QDRANT_HOST,
    apiKey: process.env.QDRANT_API_KEY,
});

await client.createCollection("items", {
    vectors: { size: 384, distance: "Cosine" },
});


 const points = menuItems.map((menuItem, idx) => ({
     id: idx,
     vector: {
         text: `${menuItem[0]} ${menuItem[1]}`,
         model: "sentence-transformers/all-MiniLM-L6-v2",
     },
     payload: {
         item_name: menuItem[0],
         description: menuItem[1],
         price: menuItem[2],
         category: menuItem[3],
     },
 }));

 await client.upsert("items", { points });