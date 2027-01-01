import "dotenv/config";
import fs from "fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { validatePlan } from "./plan-validation.js";
import { extractJson } from "./json-utils.js";
import { getOpenAIClient } from "./openai-client.js";

const PLANNING_SYSTEM_PROMPT = `
You are a video planning agent.

Convert the user's plain-language video brief into a structured JSON
planning artifact that another program can use to generate a HyperFrames
composition.

Return ONLY valid JSON.
Do not return markdown.
Do not return explanations.

The JSON must have this structure:

{
  "title": "string",
  "duration": 10,
  "width": 1920,
  "height": 1080,
  "aspect_ratio": "16:9",
  "scenes": [
    {
      "id": "scene-1",
      "start": 0,
      "duration": 3,
      "purpose": "string",
      "elements": [
        {
          "type": "text",
          "content": "string",
          "role": "eyebrow",
          "animation": "string"
        }
      ],
      "visual_direction": "string"
    }
  ],
  "assets": []
}

Rules:

- Follow the user's requested duration when one is provided.
- Infer a sensible duration only when the user does not provide one.
- Infer the requested aspect ratio.
- Use 1920x1080 for 16:9.
- Use 1080x1920 for 9:16.
- Use 1080x1080 for 1:1.
- The scene timings must cover the complete duration without gaps or
  overlaps.
- Scene count should depend on the brief. Do not force every brief into
  the same number of scenes.
- Text amount and element types should depend on the brief.
- Describe motion clearly enough for a composition generator to implement.
- Put required visual assets in the assets array.
- Do not invent external assets when CSS/HTML elements are sufficient.
`;

// Builds the planning artifact from a brief. `client` is injectable so tests
// can substitute a stub instead of calling the real model.
export async function createPlan({ brief, client } = {}) {
  if (!brief) {
    throw new Error("Se requiere una descripción (brief) del video.");
  }

  const response = await client.chat.completions.create({
    model: "gpt-5.5",
    messages: [
      { role: "system", content: PLANNING_SYSTEM_PROMPT },
      { role: "user", content: brief },
    ],
    max_tokens: 4000,
  });

  const content = response.choices[0]?.message?.content?.trim();

  if (!content) {
    throw new Error("GPT-5.5 returned no content.");
  }

  let plan;
  try {
    plan = extractJson(content);
  } catch (error) {
    throw new Error("GPT-5.5 returned invalid JSON: " + error.message);
  }

  try {
    validatePlan(plan);
  } catch (error) {
    throw new Error("Invalid planning artifact: " + error.message);
  }

  return plan;
}

async function main() {
  // Accept the video brief from the command line.
  const brief = process.argv.slice(2).join(" ").trim();

  if (!brief) {
    console.error(
      'Usage: node src/planner.js "your plain-language video brief"'
    );
    process.exit(1);
  }

  console.log("\n🎬 Creating video plan from brief...\n");
  console.log(`Brief: ${brief}\n`);

  getOpenAIClient();

  let plan;
  try {
    plan = await createPlan({ brief, client: getOpenAIClient() });
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  fs.writeFileSync(
    "plan.json",
    JSON.stringify(plan, null, 2)
  );

  console.log("✅ Planning artifact created: plan.json");
  console.log(
    `Scenes: ${plan.scenes.length} | ` +
    `Duration: ${plan.duration}s | ` +
    `Size: ${plan.width}x${plan.height}`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error.message || error);
    process.exit(1);
  });
}
