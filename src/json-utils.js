// Shared helpers for parsing model output that wraps its payload in
// Markdown code fences.
export function extractJson(text) {
  let cleaned = String(text || "").trim();

  if (cleaned.startsWith("```")) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }

  return JSON.parse(cleaned);
}
