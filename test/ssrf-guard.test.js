import test from "node:test";
import assert from "node:assert/strict";
import { createWebServer } from "../server.js";

async function withServer(t) {
  const server = createWebServer({ host: "127.0.0.1", port: 0 });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  return "http://127.0.0.1:" + server.address().port;
}

async function readUrl(origin, url) {
  const response = await fetch(origin + "/api/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url })
  });
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, body: payload };
}

test("/api/read refuses loopback, private, metadata, odd-port and credential-carrying URLs before connecting", async (t) => {
  const origin = await withServer(t);
  const blocked = [
    ["http://127.0.0.1:3999/", "loopback"],
    ["http://[::1]:3999/", "IPv6 loopback"],
    ["http://192.168.1.20/", "private class C"],
    ["http://10.0.0.1/", "private class A"],
    ["http://169.254.169.254/latest/meta-data", "cloud metadata endpoint"],
    ["http://172.16.0.5/", "private class B"],
    ["http://example.com:8080/path", "non-standard port"],
    ["http://user:pass@example.com/", "credentials in URL"],
    ["not-a-url", "not a URL at all"],
    ["ftp://example.com/", "unsupported scheme"],
    ["http://example.com/#fragment", "URL fragment"]
  ];
  for (const [url, why] of blocked) {
    const { status } = await readUrl(origin, url);
    assert.equal(status, 400, `${why} (${url}) must be rejected with 400, got ${status}`);
  }
});

test("/api/read rejects malformed JSON bodies", async (t) => {
  const origin = await withServer(t);
  const response = await fetch(origin + "/api/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{not-json"
  });
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.match(payload.error, /JSON/);
});

test("/api/read rejects bodies that are too large", async (t) => {
  const origin = await withServer(t);
  const response = await fetch(origin + "/api/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "http://example.com/".repeat(1), pad: "x".repeat(70 * 1024) })
  });
  assert.equal(response.status, 413);
});

test("static files cannot escape the web root", async (t) => {
  const origin = await withServer(t);
  const traversals = [
    "/%2e%2e%2fserver.js",
    "/%2e%2e%2f%2e%2e%2fserver.js",
    "/%2e%2e%2f%2e%2e%2f%2e%2e%2fpackage.json"
  ];
  for (const path of traversals) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 403, path);
  }
});

test("static files cannot be read as directories or by wrong methods", async (t) => {
  const origin = await withServer(t);
  const response = await fetch(origin + "/", { method: "POST" });
  assert.equal(response.status, 405);
});
