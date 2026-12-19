import { Ollama } from "ollama";

const ollama = new Ollama({
  host: "http://localhost:11434"
});

export const LLM_MODEL = "qwen2.5-coder:7b";

export async function generateAnswer(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {

  const response = await ollama.chat({
    model: LLM_MODEL,

    messages: [
      {
        role: "system",
        content: systemPrompt
      },
      {
        role: "user",
        content: userPrompt
      }
    ],

    stream: false,

    think: false,

    options: {
      temperature: 0.2,
      num_ctx: 8192,
      num_predict: 1500
    }
  });

  const answer = response.message.content.trim();

  if (!answer) {
    throw new Error("LLM returned an empty answer");
  }

  if (response.done_reason === "length") {
    console.warn("LLM answer may have been truncated");
  }

  console.log("LLM model:", response.model);

  console.log(
    "Input tokens:",
    response.prompt_eval_count
  );

  console.log(
    "Output tokens:",
    response.eval_count
  );

  return answer;
}