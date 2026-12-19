import { createInterface } from "node:readline/promises";

import {
  stdin as input,
  stdout as output
} from "node:process";

import {
  askQuestion
} from "./rag.ts";

async function main() {

  const rl = createInterface({
    input,
    output
  });

  try {

    while (true) {

      const question = await rl.question(
        "\nEnter interview question (or exit): "
      );

      if (question.trim().toLowerCase() === "exit") {
        break;
      }

      if (!question.trim()) {
        continue;
      }

      console.time("RAG response time");

      try {

        const response = await askQuestion(
          question,
          5
        );

        console.log("\n========== ANSWER ==========\n");

        console.log(response.answer);

        console.log("\n========== SOURCES ==========\n");

        console.table(response.sources);

      } catch (error) {

        console.error(error);

      } finally {

        console.timeEnd("RAG response time");

      }
    }

  } finally {

    rl.close();

  }
}

main().catch(console.error);