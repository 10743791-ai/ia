import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { requestWithSafeRedirects } from "../server.js";

// DNS router: each hostname maps to records, so the real hostname hygiene and
// address-privacy checks in resolvePublicHost still run for every hop.
function dnsRouter(records) {
  return async (host) => {
    const answer = records[host];
    if (!answer) throw new Error("not found");
    return answer;
  };
}

const publicLookup = dnsRouter({
  "example.com": [{ address: "93.184.216.34", family: 4 }],
  "other.example": [{ address: "93.184.216.34", family: 4 }]
});

// Transport mock: plays back the scripted responses like a real HTTP client
// without touching the network.
function mockTransport(responses) {
  let call = 0;
  return (requestOptions, onResponse) => {
    const spec = responses[Math.min(call, responses.length - 1)];
    call += 1;
    const req = new EventEmitter();
    req.setTimeout = () => {};
    req.write = () => {};
    req.end = () => {};
    req.destroy = (err) => { req.emit("error", err); return req; };
    let responseDestroyed = false;
    const response = new EventEmitter();
    response.statusCode = spec.statusCode;
    response.headers = spec.headers || {};
    response.destroy = () => { responseDestroyed = true; };
    process.nextTick(() => {
      onResponse(response);
      if (responseDestroyed) return;
      if (spec.body) response.emit("data", Buffer.from(spec.body));
      if (!responseDestroyed) response.emit("end");
    });
    return req;
  };
}

test("follows a redirect chain and reports the final URL", async () => {
  const deps = {
    lookup: publicLookup,
    transport: mockTransport([
      { statusCode: 301, headers: { location: "/next" } },
      { statusCode: 200, headers: { "content-type": "text/html" }, body: "<html>hello</html>" }
    ])
  };
  const response = await requestWithSafeRedirects(new URL("http://example.com/a"), {}, deps);
  assert.equal(response.statusCode, 200);
  assert.equal(response.finalUrl, "http://example.com/next");
  assert.equal(response.body.toString("utf8"), "<html>hello</html>");
});

test("passes non-redirect responses through unchanged", async () => {
  const deps = {
    lookup: publicLookup,
    transport: mockTransport([{ statusCode: 404, headers: {}, body: "nope" }])
  };
  const response = await requestWithSafeRedirects(new URL("http://example.com/missing"), {}, deps);
  assert.equal(response.statusCode, 404);
  assert.equal(response.body.toString("utf8"), "nope");
  assert.equal(response.finalUrl, "http://example.com/missing");
});

test("stops following after the redirect limit", async () => {
  const deps = {
    lookup: publicLookup,
    transport: mockTransport([
      { statusCode: 302, headers: { location: "/loop" } }
    ])
  };
  await assert.rejects(
    () => requestWithSafeRedirects(new URL("http://example.com/loop"), {}, deps),
    /límite de redirecciones/
  );
});

test("a redirect without a Location header is rejected", async () => {
  const deps = {
    lookup: publicLookup,
    transport: mockTransport([{ statusCode: 302, headers: {} }])
  };
  await assert.rejects(
    () => requestWithSafeRedirects(new URL("http://example.com/broken"), {}, deps),
    /redirección incompleta/
  );
});

test("a redirect to a non-standard port is rejected", async () => {
  const deps = {
    lookup: publicLookup,
    transport: mockTransport([
      { statusCode: 301, headers: { location: "http://example.com:8080/admin" } }
    ])
  };
  await assert.rejects(
    () => requestWithSafeRedirects(new URL("http://example.com/a"), {}, deps),
    (error) => error.statusCode === 400 && /puertos web estándar/.test(error.message)
  );
});

test("a redirect to a disallowed scheme is rejected", async () => {
  const deps = {
    lookup: publicLookup,
    transport: mockTransport([
      { statusCode: 301, headers: { location: "javascript://example.com/pwn" } }
    ])
  };
  await assert.rejects(
    () => requestWithSafeRedirects(new URL("http://example.com/a"), {}, deps),
    (error) => error.statusCode === 400 && /HTTP o HTTPS/.test(error.message)
  );
});

test("a redirect to a host resolving to a private address is blocked", async () => {
  const deps = {
    lookup: dnsRouter({
      "example.com": [{ address: "93.184.216.34", family: 4 }],
      "hostile.internal.example": [{ address: "192.168.1.10", family: 4 }]
    }),
    transport: mockTransport([
      { statusCode: 301, headers: { location: "http://hostile.internal.example/" } }
    ])
  };
  await assert.rejects(
    () => requestWithSafeRedirects(new URL("http://example.com/a"), {}, deps),
    (error) => error.statusCode === 400 && /privada o reservada/.test(error.message)
  );
});

test("connectors do not follow redirects to another origin", async () => {
  const deps = {
    lookup: dnsRouter({
      "api.example.com": [{ address: "93.184.216.34", family: 4 }],
      "other.example": [{ address: "93.184.216.34", family: 4 }]
    }),
    transport: mockTransport([
      { statusCode: 301, headers: { location: "https://other.example/v1/secret" } }
    ])
  };
  await assert.rejects(
    () => requestWithSafeRedirects(new URL("https://api.example.com/v1/a"), { httpsOnly: true, sameOriginOnly: true }, deps),
    /otro dominio/
  );
});

test("a same-origin connector redirect is followed", async () => {
  const deps = {
    lookup: dnsRouter({ "api.example.com": [{ address: "93.184.216.34", family: 4 }] }),
    transport: mockTransport([
      { statusCode: 301, headers: { location: "/v1/b" } },
      { statusCode: 200, headers: { "content-type": "application/json" }, body: "{}" }
    ])
  };
  const response = await requestWithSafeRedirects(
    new URL("https://api.example.com/v1/a"),
    { httpsOnly: true, sameOriginOnly: true },
    deps
  );
  assert.equal(response.statusCode, 200);
  assert.equal(response.finalUrl, "https://api.example.com/v1/b");
});

test("a response larger than maxBytes is rejected", async () => {
  const deps = {
    lookup: publicLookup,
    transport: mockTransport([
      { statusCode: 200, headers: { "content-type": "text/html" }, body: "x".repeat(100) }
    ])
  };
  await assert.rejects(
    () => requestWithSafeRedirects(new URL("http://example.com/big"), { maxBytes: 10 }, deps),
    (error) => error.statusCode === 413 && /límite/.test(error.message)
  );
});
