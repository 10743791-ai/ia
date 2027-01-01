import test from "node:test";
import assert from "node:assert/strict";

// Importing pipeline.js must not exit the process or require an API key:
// the client is created lazily when the pipeline actually runs.
const { extractJson, collectIssues } = await import("../src/pipeline.js");

test("extractJson parses plain JSON", () => {
  assert.deepEqual(extractJson('{"css":"body{color:red}"}'), { css: "body{color:red}" });
});

test("extractJson strips a ```json fence", () => {
  const fenced = '```json\n{"layout":{},"css":".x{}"}\n```';
  assert.deepEqual(extractJson(fenced), { layout: {}, css: ".x{}" });
});

test("extractJson strips an unlabelled ``` fence", () => {
  const fenced = '```\n{"css":".y{}"}\n```';
  assert.deepEqual(extractJson(fenced), { css: ".y{}" });
});

test("extractJson throws on unparseable content", () => {
  assert.throws(() => extractJson("this is not json"), SyntaxError);
  assert.throws(() => extractJson(""), SyntaxError);
  assert.throws(() => extractJson(null), SyntaxError);
});

test("collectIssues gathers findings from every section", () => {
  const result = {
    lint: {
      findings: [
        { code: "lint-1", severity: "warning", message: "m1", selector: ".scene-0" }
      ]
    },
    runtime: {
      findings: [
        { code: "runtime-1", severity: "error", message: "m2", time: 1.25 },
        { code: "runtime-2", severity: "error", message: "m3", dataAttributes: { "data-start": "2" } }
      ]
    },
    layout: {},
    motion: undefined,
    contrast: { findings: [] }
  };
  const issues = collectIssues(result);
  assert.equal(issues.length, 3);
  assert.deepEqual(
    issues.map((i) => [i.section, i.code]),
    [["lint", "lint-1"], ["runtime", "runtime-1"], ["runtime", "runtime-2"]]
  );
  assert.equal(issues[1].time, 1.25);
  assert.deepEqual(issues[2].dataAttributes, { "data-start": "2" });
});

test("collectIssues skips absent sections and findings without a section", () => {
  assert.deepEqual(collectIssues({}), []);
  assert.deepEqual(collectIssues({ lint: { findings: "not-an-array" } }), []);
});
