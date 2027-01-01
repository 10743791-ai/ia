import test from "node:test";
import assert from "node:assert/strict";
import { createWebServer } from "../server.js";

async function withRenderServer(t, fetchImpl) {
  const previousFetch = globalThis.fetch;
  const previousApiKey = process.env.RENDER_API_KEY;
  const previousAccessToken = process.env.WEB_ACCESS_TOKEN;
  process.env.RENDER_API_KEY = "render-test-secret";
  process.env.WEB_ACCESS_TOKEN = "panel-test-token";
  globalThis.fetch = async (input, options) => {
    if (String(input).startsWith("https://api.render.com/")) return fetchImpl(input, options);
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
    if (previousApiKey === undefined) delete process.env.RENDER_API_KEY;
    else process.env.RENDER_API_KEY = previousApiKey;
    if (previousAccessToken === undefined) delete process.env.WEB_ACCESS_TOKEN;
    else process.env.WEB_ACCESS_TOKEN = previousAccessToken;
  });
  return origin;
}

const auth = { Authorization: "Bearer panel-test-token" };

test("Render service listing returns only a safe summary", async (t) => {
  const origin = await withRenderServer(t, async (url, options) => {
    assert.equal(String(url), "https://api.render.com/v1/services?limit=100");
    assert.equal(options.headers.Authorization, "Bearer render-test-secret");
    return new Response(JSON.stringify([{
      cursor: "next-page",
      service: {
        id: "srv-dcrjanfb9u1s73ana7j0",
        name: "Infinall AI Web",
        type: "web_service",
        branch: "main",
        dashboardUrl: "https://dashboard.render.com/web/srv-dcrjanfb9u1s73ana7j0",
        repo: "https://github.com/private/repo",
        secret: "must-not-leave-server"
      }
    }]), { status: 200, headers: { "Content-Type": "application/json" } });
  });
  const response = await fetch(origin + "/api/render/services", { headers: auth });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.services[0].id, "srv-dcrjanfb9u1s73ana7j0");
  assert.equal(payload.services[0].name, "Infinall AI Web");
  assert.equal(payload.services[0].branch, "main");
  assert.equal(payload.nextCursor, null);
  assert.equal(JSON.stringify(payload).includes("must-not-leave-server"), false);
  assert.equal(JSON.stringify(payload).includes("github.com/private"), false);
});

test("Render variable updates never relay the secret value", async (t) => {
  const origin = await withRenderServer(t, async (url, options) => {
    assert.equal(String(url), "https://api.render.com/v1/services/srv-dcrjanfb9u1s73ana7j0/env-vars/GEMINI_API_KEY");
    assert.equal(options.method, "PUT");
    assert.equal(options.headers.Authorization, "Bearer render-test-secret");
    assert.deepEqual(JSON.parse(options.body), { value: "private-value" });
    return new Response(JSON.stringify({ envVar: { key: "GEMINI_API_KEY", value: "private-value" } }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  });
  const response = await fetch(origin + "/api/render/services/srv-dcrjanfb9u1s73ana7j0/env-vars/GEMINI_API_KEY", {
    method: "PUT",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ value: "private-value" })
  });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.ok, true);
  assert.equal(JSON.stringify(payload).includes("private-value"), false);
});

test("Render variable deletion calls only the named endpoint", async (t) => {
  const origin = await withRenderServer(t, async (url, options) => {
    assert.equal(String(url), "https://api.render.com/v1/services/srv-dcrjanfb9u1s73ana7j0/env-vars/OLD_TOKEN");
    assert.equal(options.method, "DELETE");
    assert.equal(options.headers.Authorization, "Bearer render-test-secret");
    return new Response(null, { status: 204 });
  });
  const response = await fetch(origin + "/api/render/services/srv-dcrjanfb9u1s73ana7j0/env-vars/OLD_TOKEN", {
    method: "DELETE", headers: auth
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
});

test("Render routes reject invalid service IDs and variable names", async (t) => {
  const origin = await withRenderServer(t, async () => {
    throw new Error("The Render API must not be called for invalid path values.");
  });
  const badService = await fetch(origin + "/api/render/services/not-a-service/env-vars/FOO", { method: "DELETE", headers: auth });
  assert.equal(badService.status, 400);
  const badKey = await fetch(origin + "/api/render/services/srv-dcrjanfb9u1s73ana7j0/env-vars/BAD%2FKEY", { method: "DELETE", headers: auth });
  assert.equal(badKey.status, 400);
});


test("Render administration reports permission failures and server outages safely", async (t) => {
  let upstreamStatus = 403;
  const origin = await withRenderServer(t, async (_url, options) => {
    assert.equal(options.headers.Authorization, "Bearer render-test-secret");
    return new Response(JSON.stringify({ message: "upstream-private-detail" }), {
      status: upstreamStatus,
      headers: { "Content-Type": "application/json" }
    });
  });
  const missingToken = await fetch(origin + "/api/render/services");
  assert.equal(missingToken.status, 401);
  const forbidden = await fetch(origin + "/api/render/services", { headers: auth });
  assert.equal(forbidden.status, 403);
  const forbiddenPayload = await forbidden.json();
  assert.match(forbiddenPayload.error, /permisos de la API key/i);
  assert.equal(JSON.stringify(forbiddenPayload).includes("upstream-private-detail"), false);
  assert.equal(JSON.stringify(forbiddenPayload).includes("render-test-secret"), false);
  upstreamStatus = 500;
  const unavailable = await fetch(origin + "/api/render/services", { headers: auth });
  assert.equal(unavailable.status, 502);
  const unavailablePayload = await unavailable.json();
  assert.match(unavailablePayload.error, /no pudo completar/i);
  assert.equal(JSON.stringify(unavailablePayload).includes("upstream-private-detail"), false);
});
