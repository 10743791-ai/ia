import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const GENERATOR = path.resolve(fileURLToPath(import.meta.url), "../../src/generator.js");

function validPlan() {
  return {
    title: "Demo",
    duration: 2,
    width: 1920,
    height: 1080,
    aspect_ratio: "16:9",
    scenes: [
      {
        id: "scene-1",
        start: 0,
        duration: 1,
        purpose: "hook",
        elements: [
          { type: "text", role: "headline", content: "<script>alert('xss')</script>", animation: "fade" },
          { type: "shape", role: "background-accent" }
        ]
      },
      {
        id: "scene-2",
        start: 1,
        duration: 1,
        purpose: "detail",
        elements: [
          { type: "text", role: "supporting", content: "A safe & boring paragraph." }
        ]
      }
    ],
    assets: []
  };
}

async function withProject(t, { plan, repair }) {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "hf-generator-test-"));
  t.after(() => fs.promises.rm(dir, { recursive: true, force: true }));
  await fs.promises.writeFile(path.join(dir, "plan.json"), JSON.stringify(plan));
  if (repair !== undefined) {
    await fs.promises.writeFile(path.join(dir, "repair.json"), JSON.stringify(repair));
  }
  return dir;
}

function runGenerator(dir) {
  return spawnSync(process.execPath, [GENERATOR], { cwd: dir, encoding: "utf8" });
}

test("generates a composition with escaped content and scene timing", async (t) => {
  const dir = await withProject(t, { plan: validPlan() });
  const result = runGenerator(dir);
  assert.equal(result.status, 0, result.stderr);

  const html = await fs.promises.readFile(path.join(dir, "index.html"), "utf8");
  // HTML content is escaped, so no raw script tag can survive into the page.
  assert.ok(!html.includes("<script>alert('xss')"), html);
  assert.match(html, /&lt;script&gt;alert/);
  assert.match(html, /data-start="0"/);
  assert.match(html, /data-start="1"/);
  assert.match(html, /data-composition-id="root"/);
  assert.match(html, /window\.__timelines/);
  assert.match(html, /data-duration="1"/);
  // Both scenes are present, zero-indexed for CSS selectors.
  assert.match(html, /class="scene clip scene-0"/);
  assert.match(html, /class="scene clip scene-1"/);
});

test("a valid repair.json is injected into the composition", async (t) => {
  const dir = await withProject(t, {
    plan: validPlan(),
    repair: { layout: {}, css: ".scene-0 .text-element { color: #ffcc00; }" }
  });
  const result = runGenerator(dir);
  assert.equal(result.status, 0, result.stderr);
  const html = await fs.promises.readFile(path.join(dir, "index.html"), "utf8");
  assert.match(html, /color: #ffcc00;/);
});

test("repair CSS that tries to load external resources is rejected", async (t) => {
  const dir = await withProject(t, {
    plan: validPlan(),
    repair: { layout: {}, css: '@import url(https://evil.example/pwn.css);' }
  });
  const result = runGenerator(dir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /repair\.json contiene CSS no permitido/);
});

test("repair CSS that is too large is rejected", async (t) => {
  const dir = await withProject(t, {
    plan: validPlan(),
    repair: { layout: {}, css: ".x {}".repeat(5000) } // > 20 000 chars
  });
  const result = runGenerator(dir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /repair\.json contiene CSS no permitido/);
});

test("repair CSS with script-like content is rejected", async (t) => {
  const dir = await withProject(t, {
    plan: validPlan(),
    repair: { layout: {}, css: "</style><script>alert(1)</script>" }
  });
  const result = runGenerator(dir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /repair\.json contiene CSS no permitido/);
});
