import test from "node:test";
import assert from "node:assert/strict";
import { createWebServer, extractWebText, isAllowedConnectorPath, isPublicAddress } from "../server.js";

test("allows public addresses and blocks private or reserved networks", () => {
  assert.equal(isPublicAddress("8.8.8.8"), true);
  assert.equal(isPublicAddress("1.1.1.1"), true);
  assert.equal(isPublicAddress("127.0.0.1"), false);
  assert.equal(isPublicAddress("10.2.3.4"), false);
  assert.equal(isPublicAddress("192.168.1.20"), false);
  assert.equal(isPublicAddress("169.254.10.2"), false);
  assert.equal(isPublicAddress("::1"), false);
  assert.equal(isPublicAddress("fd00::1"), false);
  assert.equal(isPublicAddress("2001:4860:4860::8888"), true);
  assert.equal(isPublicAddress("::ffff:192.168.1.1"), false);
});

test("extracts readable text without scripts, forms or styles", () => {
  const page = extractWebText(
    "<html><head><title>Hola &amp; mundo</title><style>oculto css</style></head>" +
    "<body><h1>Artículo principal</h1><p>Texto útil &amp; seguro.</p>" +
    "<script>window.alert('no')</script><form>datos privados</form></body></html>"
  );
  assert.equal(page.title, "Hola & mundo");
  assert.match(page.text, /Artículo principal/);
  assert.match(page.text, /Texto útil & seguro/);
  assert.doesNotMatch(page.text, /window\.alert|oculto css|datos privados/);
});

test("connector path matching enforces a path boundary", () => {
  const allowed = ["/v1/models", "/v1/responses"];
  assert.equal(isAllowedConnectorPath("/v1/models", allowed), true);
  assert.equal(isAllowedConnectorPath("/v1/models/gpt", allowed), true);
  assert.equal(isAllowedConnectorPath("/v1/models-evil", allowed), false);
  assert.equal(isAllowedConnectorPath("/v1/models%2F..%2Fadmin", allowed), false);
  assert.equal(isAllowedConnectorPath("/admin", allowed), false);
});

test("serves the dashboard and a minimal health response", async (t) => {
  const server = createWebServer({ host: "127.0.0.1", port: 0 });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const address = server.address();
  const origin = "http://127.0.0.1:" + address.port;

  const pageResponse = await fetch(origin + "/");
  assert.equal(pageResponse.status, 200);
  assert.match(pageResponse.headers.get("content-security-policy"), /default-src 'self'/);
  assert.match(await pageResponse.text(), /Infinall AI Web/);

  const healthResponse = await fetch(origin + "/api/health");
  assert.equal(healthResponse.status, 200);
  assert.deepEqual(await healthResponse.json(), { ok: true, aiEnabled: Boolean(process.env.OPENAI_API_KEY), geminiEnabled: Boolean(process.env.GEMINI_API_KEY), elevenLabsEnabled: Boolean(process.env.ELEVENLABS_API_KEY), renderEnabled: Boolean(process.env.RENDER_API_KEY), connectorCount: 0 });
});

test("requires an access token before listening on a network interface", () => {
  const previous = process.env.WEB_ACCESS_TOKEN;
  delete process.env.WEB_ACCESS_TOKEN;
  try {
    assert.throws(
      () => createWebServer({ host: "0.0.0.0", port: 3000 }),
      /WEB_ACCESS_TOKEN/
    );
  } finally {
    if (previous === undefined) delete process.env.WEB_ACCESS_TOKEN;
    else process.env.WEB_ACCESS_TOKEN = previous;
  }
});


test("validates the access token on protected endpoints while keeping the health probe public", async (t) => {
  const previous = process.env.WEB_ACCESS_TOKEN;
  process.env.WEB_ACCESS_TOKEN = "unit-test-web-access-token";
  const server = createWebServer({ host: "127.0.0.1", port: 0 });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    if (previous === undefined) delete process.env.WEB_ACCESS_TOKEN;
    else process.env.WEB_ACCESS_TOKEN = previous;
  });

  const origin = "http://127.0.0.1:" + server.address().port;
  const health = await fetch(origin + "/api/health");
  assert.equal(health.status, 200);
  const missing = await fetch(origin + "/api/connectors");
  assert.equal(missing.status, 401);
  const invalid = await fetch(origin + "/api/connectors", {
    headers: { Authorization: "Bearer incorrect-token" }
  });
  assert.equal(invalid.status, 401);
  const valid = await fetch(origin + "/api/connectors", {
    headers: { Authorization: "Bearer unit-test-web-access-token" }
  });
  assert.equal(valid.status, 200);
  const payload = await valid.json();
  assert.deepEqual(payload, { connectors: [] });
  assert.equal(JSON.stringify(payload).includes("unit-test-web-access-token"), false);
});

test("health probe stays green even with a malformed CONNECTORS_JSON", async (t) => {
  const previous = process.env.CONNECTORS_JSON;
  process.env.CONNECTORS_JSON = "{\"openai\": NOT-JSON}";
  const server = createWebServer({ host: "127.0.0.1", port: 0 });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    if (previous === undefined) delete process.env.CONNECTORS_JSON;
    else process.env.CONNECTORS_JSON = previous;
  });
  const origin = "http://127.0.0.1:" + server.address().port;
  const health = await fetch(origin + "/api/health");
  assert.equal(health.status, 200);
  const body = await health.json();
  assert.equal(body.ok, true);
  assert.equal(body.connectorCount, 0);

  const connectors = await fetch(origin + "/api/connectors");
  assert.equal(connectors.status, 503);
  const connectorsBody = await connectors.json();
  assert.match(connectorsBody.error, /CONNECTORS_JSON/);
});
