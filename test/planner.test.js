import test from "node:test";
import assert from "node:assert/strict";
import { createPlan } from "../src/planner.js";

function validPlanJson() {
  return JSON.stringify({
    title: "Demo",
    duration: 2,
    width: 1920,
    height: 1080,
    aspect_ratio: "16:9",
    scenes: [
      { id: "scene-1", start: 0, duration: 1, elements: [{ type: "text", content: "Hello" }] },
      { id: "scene-2", start: 1, duration: 1, elements: [{ type: "text", content: "World" }] }
    ],
    assets: []
  });
}

function stubClient(content, record = {}) {
  return {
    chat: {
      completions: {
        create: async (args) => {
          record.args = args;
          return { choices: [{ message: { content } }] };
        }
      }
    }
  };
}

test("returns a validated plan from a fenced model response", async () => {
  const record = {};
  const client = stubClient("```json\n" + validPlanJson() + "\n```", record);

  const plan = await createPlan({ brief: "A short promo", client });

  assert.equal(plan.title, "Demo");
  assert.equal(plan.duration, 2);
  assert.equal(record.args.model, "gpt-5.5");
  assert.equal(record.args.messages[0].role, "system");
  assert.equal(record.args.messages[1].content, "A short promo");
});

test("accepts a bare JSON response (no fences)", async () => {
  const client = stubClient(validPlanJson());
  const plan = await createPlan({ brief: "brief", client });
  assert.equal(plan.title, "Demo");
});

test("throws when the model returns no content", async () => {
  const client = stubClient("");
  await assert.rejects(() => createPlan({ brief: "brief", client }), /no content/);
});

test("throws when the model returns invalid JSON", async () => {
  const client = stubClient("not json at all");
  await assert.rejects(() => createPlan({ brief: "brief", client }), /invalid JSON/);
});

test("throws when the plan fails validation", async () => {
  const invalid = JSON.parse(validPlanJson());
  invalid.scenes[1].start = 2.5; // timing gap
  const client = stubClient(JSON.stringify(invalid));
  await assert.rejects(() => createPlan({ brief: "brief", client }), /Invalid planning artifact/);
});

test("throws when the brief is empty", async () => {
  const client = stubClient("{}");
  await assert.rejects(() => createPlan({ brief: "", client }), /brief/i);
});
