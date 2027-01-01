import test from "node:test";
import assert from "node:assert/strict";
import {
  needsImage,
  safeName,
  buildAssetPrompt,
  generateImage,
  mergePlanAssets
} from "../src/assets.js";

test("needsImage detects image-like element types", () => {
  for (const type of ["image", "IMG", "icon", "diagram", "illustration", "photo", "visual"]) {
    assert.equal(needsImage({ type }), true, type);
  }
  for (const type of ["text", "card", "code", "shape", null, undefined, "", "foo"]) {
    assert.equal(needsImage({ type }), false, String(type));
  }
  assert.equal(needsImage(null), false);
});

test("safeName normalizes and trims filenames", () => {
  assert.equal(safeName("Hello World!"), "hello-world");
  assert.equal(safeName("  --Weird__Name--  "), "weird-name");
  assert.equal(safeName(""), "");
  assert.equal(safeName("x".repeat(100)).length <= 60, true);
  assert.equal(safeName(123), "123");
});

test("buildAssetPrompt embeds the description, scene direction and aspect ratio", () => {
  const scene = { visual_direction: "clean, bright, energetic" };
  const element = { content: "glowing energy orb", type: "image" };
  const prompt = buildAssetPrompt(scene, element, { aspect_ratio: "9:16" });
  assert.match(prompt, /glowing energy orb/);
  assert.match(prompt, /clean, bright, energetic/);
  assert.match(prompt, /9:16/);
});

test("buildAssetPrompt falls back to description and then scene direction", () => {
  const scene = { visual_direction: "sunset tones" };
  const withDescription = buildAssetPrompt(scene, { description: "a sunset" }, { aspect_ratio: "16:9" });
  assert.match(withDescription, /a sunset/);

  const withOnlyScene = buildAssetPrompt(scene, {}, { aspect_ratio: "16:9" });
  assert.match(withOnlyScene, /sunset tones/);

  const defaultRatio = buildAssetPrompt(scene, { content: "orb" }, {});
  assert.match(defaultRatio, /16:9/);
});

function imageClient(response) {
  return { images: { generate: async () => response } };
}

test("generateImage returns a buffer from b64_json responses", async () => {
  const response = { data: [{ b64_json: Buffer.from("png-bytes").toString("base64") }] };
  const client = imageClient(response);
  const buffer = await generateImage({ client, plan: { aspect_ratio: "16:9" }, prompt: "orb" });
  assert.equal(buffer.toString("utf8"), "png-bytes");
});

test("generateImage picks the size from the aspect ratio", async () => {
  const sizes = [];
  const client = { images: { generate: async (args) => { sizes.push(args.size); return { data: [{ b64_json: "AAAA" }] }; } } };
  await generateImage({ client, plan: { aspect_ratio: "9:16" }, prompt: "x" });
  await generateImage({ client, plan: { aspect_ratio: "1:1" }, prompt: "x" });
  await generateImage({ client, plan: { aspect_ratio: "16:9" }, prompt: "x" });
  await generateImage({ client, plan: {}, prompt: "x" });
  assert.deepEqual(sizes, ["1024x1536", "1024x1024", "1536x1024", "1536x1024"]);
});

test("generateImage downloads url-based images (with fetch mocked)", async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({
    ok: true,
    arrayBuffer: async () => new Uint8Array(Buffer.from("downloaded-png")).buffer
  });
  try {
    const client = imageClient({ data: [{ url: "https://images.example/generated.png" }] });
    const buffer = await generateImage({ client, plan: { aspect_ratio: "16:9" }, prompt: "orb" });
    assert.equal(buffer.toString("utf8"), "downloaded-png");
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("generateImage rejects malformed responses", async () => {
  await assert.rejects(
    () => generateImage({ client: imageClient({ data: [] }), plan: {}, prompt: "x" }),
    /returned no image/
  );
  await assert.rejects(
    () => generateImage({ client: imageClient({ data: [{}] }), plan: {}, prompt: "x" }),
    /neither b64_json nor url/
  );
});

test("mergePlanAssets merges, deduplicates and keeps planner entries first", () => {
  const plan = {
    assets: [
      "assets/existing-planner-asset.png",
      { path: "assets/declared.png", scene: "scene-1", type: "image" }
    ],
    scenes: [
      {
        id: "scene-1",
        elements: [
          { type: "image", content: "orb", asset: "assets/generated.png" },
          { type: "image", content: "orb", asset: "assets/existing-planner-asset.png" }
        ]
      },
      { id: "scene-2", elements: [{ type: "text", content: "plain" }] },
      { id: "scene-3" } // no elements array at all
    ]
  };

  const generatedCount = mergePlanAssets(plan);
  assert.equal(generatedCount, 2);
  const paths = plan.assets.map((e) => (typeof e === "string" ? e : e.path));
  assert.deepEqual(paths, [
    "assets/existing-planner-asset.png",
    "assets/declared.png",
    "assets/generated.png"
  ]);
  // The duplicate generated path must not shadow the planner's declaration.
  assert.equal(paths.filter((p) => p === "assets/existing-planner-asset.png").length, 1);
});
