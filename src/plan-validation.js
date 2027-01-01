const MAX_DURATION_SECONDS = 600;
const MAX_SCENES = 100;
const MAX_DIMENSION = 7680;
const EPSILON = 0.01;

export function validatePlan(plan) {
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) throw new TypeError("El plan debe ser un objeto JSON.");
  if (typeof plan.title !== "string" || !plan.title.trim()) throw new TypeError("El plan necesita un título.");
  const duration = Number(plan.duration);
  if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_DURATION_SECONDS) throw new RangeError("Duración fuera de rango.");
  for (const key of ["width", "height"]) {
    const value = Number(plan[key]);
    if (!Number.isInteger(value) || value <= 0 || value > MAX_DIMENSION) throw new RangeError("Dimensión inválida: " + key);
  }
  if (!Array.isArray(plan.scenes) || !plan.scenes.length || plan.scenes.length > MAX_SCENES) throw new TypeError("Cantidad de escenas inválida.");
  if (plan.assets !== undefined && !Array.isArray(plan.assets)) throw new TypeError("assets debe ser una lista.");
  let expectedStart = 0;
  const ids = new Set();
  for (const [i, scene] of plan.scenes.entries()) {
    if (!scene || typeof scene !== "object" || Array.isArray(scene)) throw new TypeError("Escena inválida: " + (i + 1));
    if (typeof scene.id !== "string" || !scene.id.trim() || ids.has(scene.id)) throw new TypeError("Cada escena necesita un id único.");
    ids.add(scene.id);
    const start = Number(scene.start);
    const length = Number(scene.duration);
    if (!Number.isFinite(start) || !Number.isFinite(length) || length <= 0) throw new RangeError("Tiempo inválido en escena " + (i + 1));
    if (Math.abs(start - expectedStart) > EPSILON) throw new RangeError("La escena " + (i + 1) + " tiene un hueco o solapamiento.");
    expectedStart = start + length;
    if (expectedStart > duration + EPSILON) throw new RangeError("La escena supera la duración total.");
    if (!Array.isArray(scene.elements)) throw new TypeError("elements debe ser una lista en escena " + (i + 1));
    for (const [j, element] of scene.elements.entries()) {
      if (!element || typeof element !== "object" || Array.isArray(element) || typeof element.type !== "string" || !element.type.trim()) throw new TypeError("Elemento sin tipo válido en escena " + (i + 1) + ", elemento " + (j + 1));
      for (const field of ["content", "description", "role", "animation", "asset"]) {
        if (element[field] !== undefined && typeof element[field] !== "string") throw new TypeError(field + " debe ser texto.");
      }
    }
  }
  if (Math.abs(expectedStart - duration) > EPSILON) throw new RangeError("La suma de escenas no coincide con la duración total.");
  return true;
}
