import fs from "fs";
import { execFileSync } from "child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import "dotenv/config";
import { validatePlan } from "./plan-validation.js";
import { extractJson } from "./json-utils.js";
import { getOpenAIClient } from "./openai-client.js";

const MAX_REPAIR_ATTEMPTS = 3;
const PLAN_FILE = "plan.json";
const GENERATOR = "src/generator.js";

const getClient = getOpenAIClient;

function run(command, args) {
  return execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function defaultGeneratePlan(brief) {
  if (!brief) return;

  console.log("\n🧠 Generating planning artifact from brief...");
  run("node", ["src/planner.js", brief]);
}

function defaultGenerateAssets() {
  console.log("\n🖼️ Generating visual assets with GPT-Image-2...");
  run("node", ["src/assets.js"]);
}

function defaultGenerateComposition() {
  console.log("\n🎬 Generating composition from plan...");
  run("node", [GENERATOR]);
}

function defaultRenderVideo() {
  console.log("\n🎥 Rendering final video...\n");
  fs.mkdirSync("renders", { recursive: true });
  const outputPath = "renders/final.mp4";
  run("npx", [
    "--yes",
    "hyperframes@0.8.27",
    "render",
    ".",
    "--output",
    outputPath,
  ]);
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
    throw new Error("Render terminó sin crear un MP4 válido en " + outputPath);
  }
  console.log("✅ Final video rendered: " + outputPath);
}

function defaultRunHyperFramesCheck() {
  console.log("\n🔍 Running HyperFrames verification gate...\n");

  try {
    const output = run("npx", [
      "--yes",
      "hyperframes@0.8.27",
      "check",
      ".",
      "--json",
    ]);

    return JSON.parse(output);
  } catch (error) {
    if (error.stdout) {
      try {
        return JSON.parse(error.stdout);
      } catch {}
    }

    console.error(error.stderr || error.message);
    throw new Error("Verification gate could not be executed.");
  }
}

function defaultValidateCurrentPlan() {
  const plan = JSON.parse(fs.readFileSync(PLAN_FILE, "utf8"));
  validatePlan(plan);
  return plan;
}

function defaultWriteVerificationResult(result, attempt) {
  fs.writeFileSync(
    `verification/check-${attempt}.json`,
    JSON.stringify(result, null, 2)
  );
}

export function collectIssues(result) {
  const issues = [];
  if (!result || typeof result !== "object") return issues;

  for (const [sectionName, section] of Object.entries({
    lint: result.lint,
    runtime: result.runtime,
    layout: result.layout,
    motion: result.motion,
    contrast: result.contrast,
  })) {
    if (!section || !Array.isArray(section.findings)) continue;

    for (const finding of section.findings) {
      if (!finding || typeof finding !== "object") continue;

      issues.push({
        section: sectionName,
        code: finding.code,
        severity: finding.severity,
        message: finding.message,
        selector: finding.selector,
        time: finding.time,
        dataAttributes: finding.dataAttributes,
      });
    }
  }

  return issues;
}

function printIssues(issues) {
  console.log("\n❌ Verification failed.\n");

  for (const issue of issues) {
    console.log(
      `[${issue.section}] ${issue.severity || "error"}: ${
        issue.code || "unknown"
      }`
    );

    if (issue.message) {
      console.log(`  ${issue.message}`);
    }

    if (issue.selector) {
      console.log(`  selector: ${issue.selector}`);
    }

    if (issue.time !== undefined) {
      console.log(`  time: ${issue.time}s`);
    }

    console.log();
  }
}

export { extractJson };

async function defaultRepairPlan(issues, attempt) {
  const apiClient = getClient();
  const currentPlan = JSON.parse(
    fs.readFileSync(PLAN_FILE, "utf8")
  );

  const existingRepair = fs.existsSync("repair.json")
    ? JSON.parse(fs.readFileSync("repair.json", "utf8"))
    : { layout: {}, css: "" };

  console.log(
    `\n🔧 Asking GPT-5.5 to repair the composition (${attempt}/${MAX_REPAIR_ATTEMPTS})...`
  );

  const response = await apiClient.chat.completions.create({
    model: "gpt-5.5",
    messages: [
      {
        role: "system",
        content: `
You are the self-repair controller for a HyperFrames video generator.

HyperFrames has inspected the generated composition and found issues.

Your job is NOT to redesign the video.
Your job is to produce concrete repair instructions that change the
generated composition enough to resolve the reported issues.

Return ONLY valid JSON with exactly this shape:

{
  "layout": {},
  "css": "string"
}

The "css" field contains CSS overrides that will be inserted into the
generated HyperFrames composition.

Important:
- Repair the actual reported problem.
- Prefer targeted CSS fixes when the issue is layout/overlap.
- Use the ACTUAL generated scene selectors.
- Scenes are zero-indexed in the generated HTML:
  first scene = .scene-0
  second scene = .scene-1
  third scene = .scene-2
  fourth scene = .scene-3
- Therefore, never assume the human scene number equals the CSS selector.
- Use scene-specific selectors such as .scene-2 .headline only when the
  reported issue actually belongs to the third scene.
- Do not rely on changing animation descriptions.
- Do not use JavaScript.
- Do not use external libraries.
- Do not remove required content.
- Keep the composition visually coherent.
- Keep the existing creative direction.
- CSS must be valid.
- The repair must be deterministic.

For content_overlap:
- Move conflicting elements apart.
- Reduce max-width/font-size if necessary.
- Use scene-specific selectors.
- Ensure text and cards have sufficient separation.

For contrast:
- Change text/background contrast using CSS.

For motion:
- Do not create extreme movement or excessive animation.

For lint:
- Only address the reported lint issue if it is actionable.
        `,
      },
      {
        role: "user",
        content: JSON.stringify(
          {
            current_plan: currentPlan,
            existing_repair: existingRepair,
            verification_issues: issues,
          },
          null,
          2
        ),
      },
    ],
    max_tokens: 4000,
  });

  const content =
    response.choices[0]?.message?.content?.trim();

  if (!content) {
    throw new Error("GPT-5.5 returned no repair instructions.");
  }

  let repaired;

  try {
    repaired = extractJson(content);
  } catch {
    throw new Error(
      "GPT-5.5 returned unusable repair JSON."
    );
  }

  if (
    !repaired ||
    typeof repaired !== "object" ||
    typeof repaired.css !== "string"
  ) {
    throw new Error(
      "GPT-5.5 returned an invalid repair structure."
    );
  }

  fs.writeFileSync(
    "repair.json",
    JSON.stringify(repaired, null, 2)
  );

  console.log("✅ Concrete repair instructions written to repair.json.");
}

/**
 * Runs the verification/repair loop and returns an exit code.
 * Every step that touches the environment goes through `deps`, so tests can
 * inject fakes without spawning real subprocesses or talking to GPT-5.5.
 */
export async function main(deps = {}) {
  const ensureClient = deps.ensureClient || getClient;
  const generatePlan = deps.generatePlan || defaultGeneratePlan;
  const generateAssets = deps.generateAssets || defaultGenerateAssets;
  const generateComposition = deps.generateComposition || defaultGenerateComposition;
  const validateCurrentPlan = deps.validateCurrentPlan || defaultValidateCurrentPlan;
  const runCheck = deps.runCheck || defaultRunHyperFramesCheck;
  const repairPlan = deps.repairPlan || defaultRepairPlan;
  const renderVideo = deps.renderVideo || defaultRenderVideo;
  const writeVerificationResult = deps.writeVerificationResult || defaultWriteVerificationResult;
  const brief = deps.brief !== undefined ? deps.brief : process.argv.slice(2).join(" ").trim();

  // Fail fast with a clear message when the API key is missing.
  ensureClient();

  fs.mkdirSync("verification", { recursive: true });
  // Do not carry repair CSS from a previous video into a new run.
  if (fs.existsSync("repair.json")) fs.rmSync("repair.json");

  /*
   * If a brief is supplied, create a fresh planning artifact first.
   * Otherwise preserve the existing plan.json workflow.
   */
  generatePlan(brief);
  validateCurrentPlan();
  generateAssets();
  validateCurrentPlan();
  generateComposition();

  for (let attempt = 0; attempt <= MAX_REPAIR_ATTEMPTS; attempt++) {
    console.log(
      `\n========== VERIFICATION ATTEMPT ${attempt + 1} ==========\n`
    );

    const result = await runCheck(attempt + 1);

    writeVerificationResult(result, attempt + 1);

    if (result && result.ok === true) {

      console.log("\n✅ HyperFrames gate PASSED.\n");

      console.log("Verification complete.");

      renderVideo();

      console.log("\n🎉 End-to-end pipeline complete.");

      console.log("🎥 Video: renders/final.mp4");

      return 0;

    }

    const issues = collectIssues(result);
    printIssues(issues);

    if (attempt === MAX_REPAIR_ATTEMPTS) {
      console.error(
        `\n💥 Verification failed after ${MAX_REPAIR_ATTEMPTS} repair attempts.`
      );
      console.error(
        "The generator refuses to produce a final video."
      );
      return 1;
    }

    try {
      await repairPlan(issues, attempt + 1);
      validateCurrentPlan();
      generateComposition();
    } catch (error) {
      console.error("\n💥 Repair failed.");
      console.error(error.message);
      console.error(
        "The generator refuses to silently continue with an invalid composition."
      );
      return 1;
    }
  }

  // The loop always returns inside the conditions above; reach 1 for safety.
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main()
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error("\n💥 Pipeline failed.");
      console.error(error);
      process.exit(1);
    });
}
