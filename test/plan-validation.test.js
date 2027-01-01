import test from "node:test";
import assert from "node:assert/strict";
import { validatePlan } from "../src/plan-validation.js";

const valid = () => ({
  title: "Demo", duration: 5, width: 1920, height: 1080,
  scenes: [
    { id: "s1", start: 0, duration: 2, elements: [{ type: "text", content: "Hola" }] },
    { id: "s2", start: 2, duration: 3, elements: [{ type: "shape" }] }
  ],
  assets: []
});

test("accepts a valid plan", () => assert.equal(validatePlan(valid()), true));
test("rejects timing gaps", () => { const p=valid(); p.scenes[1].start=2.5; assert.throws(()=>validatePlan(p), /hueco o solapamiento/); });
test("rejects mismatched total duration", () => { const p=valid(); p.duration=6; assert.throws(()=>validatePlan(p), /no coincide/); });
test("rejects invalid dimensions", () => { const p=valid(); p.width=0; assert.throws(()=>validatePlan(p), /Dimensión inválida/); });
test("rejects elements without type", () => { const p=valid(); p.scenes[0].elements[0]={content:"x"}; assert.throws(()=>validatePlan(p), /tipo válido/); });
test("rejects duplicate scene ids", () => { const p=valid(); p.scenes[1].id="s1"; assert.throws(()=>validatePlan(p), /id único/); });
