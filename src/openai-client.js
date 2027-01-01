import OpenAI from "openai";

// Shared lazy client. The client is created on first use so this module can be
// imported by tests without an API key or by the pipeline without starting.
let client = null;

export function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    console.error("Falta OPENAI_API_KEY. Configúrala en el entorno o en .env.");
    process.exit(1);
  }
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      ...(process.env.OPENAI_BASE_URL ? { baseURL: process.env.OPENAI_BASE_URL } : {}),
    });
  }
  return client;
}
