import OpenAI from "openai";
import "dotenv/config";

// Lets you smoke-test your OpenAI connection.
//
// The key is sent only to the endpoint you explicitly configure with
// OPENAI_BASE_URL (or the official OpenAI endpoint when unset). Never point
// this at an untrusted third-party provider with your credentials.

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error("Falta OPENAI_API_KEY. Configúrala en el entorno o en .env.");
  process.exit(1);
}

const client = new OpenAI({
  apiKey,
  ...(process.env.OPENAI_BASE_URL ? { baseURL: process.env.OPENAI_BASE_URL } : {}),
});

try {
  const response = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    messages: [
      {
        role: "user",
        content: "Reply with exactly: API TEST SUCCESS",
      },
    ],
    max_tokens: 300,
  });

  console.log(response.choices[0].message.content);
} catch (error) {
  console.error("Error:", error.message);
  process.exit(1);
}
