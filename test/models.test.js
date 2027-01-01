import test from "node:test";
import assert from "node:assert/strict";
import { createWebServer } from "../server.js";

async function withModelServer(t, { keys, upstream }) {
  const previousFetch = globalThis.fetch;
  const envNames = ["OPENAI_API_KEY", "GEMINI_API_KEY", "OPENROUTER_API_KEY", "WEB_ACCESS_TOKEN"];
  const previousEnv = Object.fromEntries(envNames.map((key) => [key, process.env[key]]));
  for (const key of envNames) delete process.env[key];
  Object.assign(process.env, keys, { WEB_ACCESS_TOKEN: "models-test-token" });
  globalThis.fetch = async (input, options) => {
    const url = String(input);
    if (/^https:\/\/(api\.openai\.com|generativelanguage\.googleapis\.com|openrouter\.ai)\//.test(url)) return upstream(url, options);
    return previousFetch(input, options);
  };
  const server = createWebServer({ host: "0.0.0.0", port: 0 });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "0.0.0.0", resolve);
  });
  const origin = "http://127.0.0.1:" + server.address().port;
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    globalThis.fetch = previousFetch;
    for (const key of envNames) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
  });
  return origin;
}

const auth = { Authorization: "Bearer models-test-token" };

test("catalog lists compatible models without exposing provider API keys", async (t) => {
  const origin = await withModelServer(t, {
    keys: { OPENAI_API_KEY: "openai-secret-catalog", GEMINI_API_KEY: "gemini-secret-catalog", OPENROUTER_API_KEY: "openrouter-secret-catalog" },
    upstream: async (url, options) => {
      if (url === "https://api.openai.com/v1/models") {
        assert.equal(options.headers.Authorization, "Bearer openai-secret-catalog");
        return new Response(JSON.stringify({ data: [{ id: "gpt-5-mini" }, { id: "o3" }, { id: "whisper-1" }] }), { status: 200 });
      }
      if (url === "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000") {
        assert.equal(options.headers["x-goog-api-key"], "gemini-secret-catalog");
        return new Response(JSON.stringify({ models: [
          { name: "models/gemini-2.5-flash", displayName: "Gemini Flash", supportedGenerationMethods: ["generateContent"] },
          { name: "models/imagen-3", supportedGenerationMethods: ["predict"] }
        ] }), { status: 200 });
      }
      if (url === "https://openrouter.ai/api/v1/models?output_modalities=text&limit=200") {
        assert.equal(options.headers.Authorization, "Bearer openrouter-secret-catalog");
        return new Response(JSON.stringify({ data: [
          { id: "anthropic/claude-example", name: "Claude Example", architecture: { output_modalities: ["text"] } },
          { id: "provider/audio-example", architecture: { output_modalities: ["audio"] } }
        ] }), { status: 200 });
      }
      throw new Error("Unexpected upstream URL: " + url);
    }
  });
  const response = await fetch(origin + "/api/models", { headers: auth });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.deepEqual(payload.providers.map((p) => [p.id, p.enabled]), [["openai",true],["gemini",true],["openrouter",true]]);
  assert.deepEqual(payload.providers[0].models.map((m) => m.id), ["gpt-5-mini","o3"]);
  assert.deepEqual(payload.providers[1].models.map((m) => m.id), ["gemini-2.5-flash"]);
  assert.deepEqual(payload.providers[2].models.map((m) => m.id), ["anthropic/claude-example"]);
  const json = JSON.stringify(payload);
  for (const secret of ["openai-secret-catalog","gemini-secret-catalog","openrouter-secret-catalog"]) assert.equal(json.includes(secret), false);
});

test("catalog handles missing provider API keys without external calls", async (t) => {
  const origin = await withModelServer(t, { keys: {}, upstream: async () => { throw new Error("Unexpected provider request."); } });
  const response = await fetch(origin + "/api/models", { headers: auth });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.providers.every((p) => !p.enabled && p.models.length === 0), true);
});

test("chat validates model IDs, calls OpenAI on the server and returns only response text", async (t) => {
  const origin = await withModelServer(t, {
    keys: { OPENAI_API_KEY: "openai-secret-chat" },
    upstream: async (url, options) => {
      if (url === "https://api.openai.com/v1/models") {
        return new Response(JSON.stringify({ data: [{ id: "gpt-5-mini" }] }), { status: 200 });
      }
      if (url === "https://api.openai.com/v1/chat/completions") {
        assert.equal(options.headers.Authorization, "Bearer openai-secret-chat");
        const body = JSON.parse(options.body);
        assert.equal(body.model, "gpt-5-mini");
        assert.equal(body.messages[0].content, "Hola");
        return new Response(JSON.stringify({ choices: [{ message: { content: "Hola, respuesta de prueba." } }] }), { status: 200 });
      }
      throw new Error("Unexpected upstream URL: " + url);
    }
  });
  const response = await fetch(origin + "/api/chat", {
    method: "POST", headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ provider: "openai", model: "gpt-5-mini", prompt: "Hola" })
  });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.answer, "Hola, respuesta de prueba.");
  assert.equal(payload.model, "gpt-5-mini");
  assert.equal(JSON.stringify(payload).includes("openai-secret-chat"), false);
  const invalid = await fetch(origin + "/api/chat", {
    method: "POST", headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ provider: "openai", model: "unknown-model", prompt: "Hola" })
  });
  assert.equal(invalid.status, 400);
});

test("model catalog requires panel access token on a remote service", async (t) => {
  const origin = await withModelServer(t, { keys: {}, upstream: async () => { throw new Error("Unexpected provider request."); } });
  const response = await fetch(origin + "/api/models");
  assert.equal(response.status, 401);
});
