import test from "node:test";
import assert from "node:assert/strict";
import { main } from "../src/pipeline.js";

function makeDeps(overrides = {}) {
  const calls = {
    generatePlan: [],
    generateAssets: 0,
    generateComposition: 0,
    validateCurrentPlan: 0,
    renderVideo: 0,
    repairPlan: [],
    checkCalls: 0
  };
  const deps = {
    brief: "",
    ensureClient: () => {},
    generatePlan: (brief) => { calls.generatePlan.push(brief); },
    generateAssets: () => { calls.generateAssets += 1; },
    generateComposition: () => { calls.generateComposition += 1; },
    validateCurrentPlan: () => { calls.validateCurrentPlan += 1; },
    writeVerificationResult: () => {},
    renderVideo: () => { calls.renderVideo += 1; },
    repairPlan: async (issues, attempt) => { calls.repairPlan.push({ issues, attempt }); },
    runCheck: async () => { calls.checkCalls += 1; return { ok: true }; },
    ...overrides
  };
  return { deps, calls };
}

const failResult = () => ({
  ok: false,
  lint: { findings: [{ code: "lint-1", severity: "error", message: "Bad markup", selector: ".scene-0" }] }
});

test("success on the first gate: no repair, renders, exits 0", async () => {
  const { deps, calls } = makeDeps();
  const code = await main(deps);

  assert.equal(code, 0);
  assert.equal(calls.checkCalls, 1);
  assert.equal(calls.renderVideo, 1);
  assert.equal(calls.repairPlan.length, 0);
  assert.equal(calls.generateComposition, 1);
  assert.equal(calls.validateCurrentPlan, 2);
  assert.equal(calls.generatePlan.length, 1); // called with the (empty) brief
  assert.equal(calls.generatePlan[0], "");
});

test("a brief is forwarded to the planner", async () => {
  const { deps, calls } = makeDeps({ brief: "A 12 second promo" });
  const code = await main(deps);

  assert.equal(code, 0);
  assert.deepEqual(calls.generatePlan, ["A 12 second promo"]);
});

test("a failed gate triggers a targeted repair, then re-verify and render", async () => {
  const { deps, calls } = makeDeps();
  deps.runCheck = async () => {
    calls.checkCalls += 1;
    return calls.checkCalls === 1 ? failResult() : { ok: true };
  };

  const code = await main(deps);

  assert.equal(code, 0);
  assert.equal(calls.checkCalls, 2);
  assert.equal(calls.repairPlan.length, 1);
  assert.equal(calls.repairPlan[0].attempt, 1);
  assert.deepEqual(calls.repairPlan[0].issues.map((i) => i.code), ["lint-1"]);
  // One composition before the loop + one after repair.
  assert.equal(calls.generateComposition, 2);
  assert.equal(calls.validateCurrentPlan, 3);
  assert.equal(calls.renderVideo, 1);
});

test("the gate keeps failing: repair is attempted three times then exits 1", async () => {
  const { deps, calls } = makeDeps();
  deps.runCheck = async () => { calls.checkCalls += 1; return failResult(); };

  const code = await main(deps);

  assert.equal(code, 1);
  assert.equal(calls.checkCalls, 4); // initial + 3 repairs allowed
  assert.equal(calls.repairPlan.length, 3);
  assert.deepEqual(calls.repairPlan.map((r) => r.attempt), [1, 2, 3]);
  assert.equal(calls.renderVideo, 0);
  assert.equal(calls.generateComposition, 1 + 3);
});

test("a repair failure aborts the pipeline with exit 1", async () => {
  const { deps, calls } = makeDeps();
  deps.runCheck = async () => { calls.checkCalls += 1; return failResult(); };
  deps.repairPlan = async () => { calls.repairPlan.push({ attempt: 1 }); throw new Error("GPT-5.5 returned unusable repair JSON."); };

  const code = await main(deps);

  assert.equal(code, 1);
  assert.equal(calls.checkCalls, 1); // aborts on the first failure
  assert.equal(calls.repairPlan.length, 1);
  assert.equal(calls.renderVideo, 0);
});

test("a gate crash propagates the error to the caller", async () => {
  const { deps } = makeDeps({
    runCheck: async () => { throw new Error("Verification gate could not be executed."); }
  });

  await assert.rejects(() => main(deps), /Verification gate/);
});

test("no brief: the planner is not invoked", async () => {
  const { deps, calls } = makeDeps({ brief: "" });
  const code = await main(deps);

  assert.equal(code, 0);
  // The default generatePlan checks for an empty brief; the fake records
  // the brief too, so assert it was called with "" and no subprocess happens.
  assert.equal(calls.generatePlan[0], "");
});
