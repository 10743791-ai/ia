const state = {
  page: null,
  connectors: [],
  aiEnabled: false,
  statusRequestId: 0
};

const byId = (id) => document.getElementById(id);

function authHeaders() {
  const token = byId("access-token").value.trim();
  return token ? { Authorization: "Bearer " + token } : {};
}

async function apiFetch(path, options = {}) {
  const headers = { ...authHeaders(), ...(options.headers || {}) };
  if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "La solicitud falló (HTTP " + response.status + ").");
    error.status = response.status;
    throw error;
  }
  return data;
}

function describeApiError(error) {
  const status = Number(error?.status || 0);
  if (status === 401) return "Acceso no autorizado (401). Comprueba que WEB_ACCESS_TOKEN coincida exactamente con el valor configurado en Render.";
  if (status === 403) return "Acceso denegado (403). El token fue reconocido, pero no tiene permisos para esta operación.";
  if (status === 404) return "No se encontró el recurso solicitado (404). Comprueba la ruta y la configuración del servicio.";
  if (status === 429) return "Se alcanzó el límite de solicitudes (429). Espera un momento y vuelve a intentarlo.";
  if (status >= 500) return "El servidor tuvo un problema (HTTP " + status + "). Revisa los registros de Render y vuelve a intentarlo.";
  if (!status) return "No se pudo conectar con el servidor. Comprueba tu conexión y que el servicio de Render esté activo.";
  return error?.message || "La solicitud no pudo completarse.";
}

function setTokenStatus(message, kind = "") {
  const node = byId("token-status");
  if (!node) return;
  node.textContent = message;
  node.className = "token-status" + (kind ? " " + kind : "");
}

function setBusy(button, busy, label) {
  button.disabled = busy;
  button.dataset.originalLabel ||= button.textContent.trim();
  button.textContent = busy ? label : button.dataset.originalLabel;
}

function setStatus(id, message, kind = "") {
  const node = byId(id);
  node.textContent = message;
  node.className = "inline-status" + (kind ? " " + kind : "");
}

function escapeForDisplay(value) {
  return String(value ?? "");
}

function countWords(text) {
  return text.trim() ? text.trim().split(/\s+/u).length : 0;
}

function readingMinutes(words) {
  return Math.max(1, Math.ceil(words / 200));
}

function findKeywords(text) {
  const stop = new Set(("para como este esta estos estas desde donde cuando sobre entre hasta porque pero también todo todos una uno unas unos con sin del las los por que sus son ser fue han hay más muy ya puede pueden cómo qué cual cuales al se lo la el y o u de en a es un").split(/\s+/u));
  const counts = new Map();
  for (const word of text.toLocaleLowerCase("es").match(/[\p{L}\p{N}]{4,}/gu) || []) {
    if (!stop.has(word)) counts.set(word, (counts.get(word) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([word]) => word);
}

function renderPage(page) {
  state.page = page;
  const words = countWords(page.text);
  byId("result-empty").hidden = true;
  byId("reader-output").hidden = false;
  byId("result-title").textContent = page.title;
  byId("result-badge").textContent = "Página leída";
  byId("source-link").href = page.url;
  byId("source-link").textContent = page.url;
  byId("page-stats").replaceChildren();
  [
    [words.toLocaleString("es"), "palabras"],
    [readingMinutes(words) + " min", "de lectura"],
    [page.characters.toLocaleString("es"), "caracteres"]
  ].forEach(([value, label]) => {
    const item = document.createElement("div");
    item.className = "stat-item";
    const strong = document.createElement("strong");
    strong.textContent = value;
    const small = document.createElement("span");
    small.textContent = label;
    item.append(strong, small);
    byId("page-stats").append(item);
  });

  byId("keywords").replaceChildren();
  const keywords = findKeywords(page.text);
  if (keywords.length) {
    const label = document.createElement("span");
    label.className = "keyword-label";
    label.textContent = "Temas detectados";
    byId("keywords").append(label);
    keywords.forEach((word) => {
      const tag = document.createElement("span");
      tag.className = "keyword";
      tag.textContent = word;
      byId("keywords").append(tag);
    });
  }
  byId("article-text").textContent = page.text;
  byId("summary-box").hidden = true;
  byId("summary-text").textContent = "";
  byId("summarize-button").disabled = !state.aiEnabled;
  byId("ai-note").textContent = state.aiEnabled ? "El resumen se genera bajo demanda." : "Configura OPENAI_API_KEY para activar el resumen.";
}

async function loadStatus() {
  const requestId = ++state.statusRequestId;
  setTokenStatus("Verificando el acceso al servidor…");
  try {
    const healthResponse = await fetch("/api/health");
    const health = await healthResponse.json().catch(() => ({}));
    if (!healthResponse.ok) {
      const error = new Error(health.error || "No se pudo consultar el estado del servidor.");
      error.status = healthResponse.status;
      throw error;
    }
    if (requestId !== state.statusRequestId) return;

    state.aiEnabled = Boolean(health.aiEnabled);
    byId("eleven-button").disabled = !health.elevenLabsEnabled;
    setStatus("eleven-status", health.elevenLabsEnabled ? "ElevenLabs está listo." : "Configura ELEVENLABS_API_KEY en Render para activar la voz.");
    byId("ai-note").textContent = state.aiEnabled ? "Resumen con IA disponible." : "Configura OPENAI_API_KEY para activar el resumen.";

    const data = await apiFetch("/api/connectors");
    if (requestId !== state.statusRequestId) return;

    state.connectors = data.connectors || [];
    renderConnectors();
    byId("server-status").textContent = "Servidor conectado";
    byId("status-dot").classList.add("online");
    setTokenStatus(byId("access-token").value.trim()
      ? "Token verificado correctamente."
      : "Servidor disponible; no se necesita token en este entorno.");
    setStatus("api-status", state.connectors.length
      ? "Conexión validada. Los conectores están disponibles."
      : "Conexión validada. No hay conectores configurados.", state.connectors.length ? "success" : "");
  } catch (error) {
    if (requestId !== state.statusRequestId) return;
    byId("server-status").textContent = error.status === 401
      ? "Token requerido"
      : error.status === 403 ? "Acceso denegado" : "Acceso pendiente";
    byId("status-dot").classList.remove("online");
    const message = describeApiError(error);
    setTokenStatus(message, "error");
    setStatus("api-status", message, "error");
    state.connectors = [];
    renderConnectors();
  }
}

function renderConnectors() {
  const select = byId("connector-select");
  select.replaceChildren();
  if (!state.connectors.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No hay conectores configurados";
    select.append(option);
    select.disabled = true;
    byId("api-button").disabled = true;
    byId("connector-help").hidden = false;
    return;
  }
  select.disabled = false;
  byId("api-button").disabled = false;
  byId("connector-help").hidden = true;
  state.connectors.forEach((connector) => {
    const option = document.createElement("option");
    option.value = connector.id;
    option.textContent = connector.label + " (" + connector.id + ")";
    select.append(option);
  });
  updateMethods();
}

function selectedConnector() {
  return state.connectors.find((connector) => connector.id === byId("connector-select").value);
}

function updateMethods() {
  const connector = selectedConnector();
  const select = byId("api-method");
  select.replaceChildren();
  (connector?.allowedMethods || ["GET"]).forEach((method) => {
    const option = document.createElement("option");
    option.value = method;
    option.textContent = method;
    select.append(option);
  });
  const firstPath = connector?.allowedPaths?.[0] || "";
  byId("api-path").placeholder = firstPath + "/...";
  if (!byId("api-path").value.trim()) byId("api-path").value = firstPath;
  updateBodyHint();
}

function updateBodyHint() {
  const method = byId("api-method").value;
  const needsBody = ["POST", "PUT", "PATCH"].includes(method);
  byId("api-body").disabled = !needsBody;
  byId("api-body").placeholder = needsBody ? '{"mensaje":"Hola desde Infinall AI"}' : "Este método no utiliza cuerpo JSON.";
}

byId("read-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = byId("read-button");
  const rawUrl = byId("site-url").value.trim();
  const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : "https://" + rawUrl;
  setBusy(button, true, "Leyendo página…");
  setStatus("read-status", "Conectando con el sitio…");
  try {
    const page = await apiFetch("/api/read", { method: "POST", body: JSON.stringify({ url }) });
    renderPage(page);
    setStatus("read-status", "Contenido extraído correctamente.", "success");
  } catch (error) {
    setStatus("read-status", describeApiError(error), "error");
  } finally {
    setBusy(button, false);
  }
});

byId("summarize-button").addEventListener("click", async () => {
  if (!state.page) return;
  const button = byId("summarize-button");
  setBusy(button, true, "Analizando…");
  setStatus("read-status", "La IA está preparando el resumen…");
  try {
    const result = await apiFetch("/api/analyze", {
      method: "POST",
      body: JSON.stringify({ title: state.page.title, url: state.page.url, text: state.page.text })
    });
    byId("summary-text").textContent = result.summary;
    byId("summary-box").hidden = false;
    setStatus("read-status", "Resumen generado.", "success");
  } catch (error) {
    setStatus("read-status", describeApiError(error), "error");
  } finally {
    setBusy(button, false);
  }
});

byId("connector-select").addEventListener("change", () => {
  byId("api-path").value = "";
  updateMethods();
});
byId("api-method").addEventListener("change", updateBodyHint);

byId("connector-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const connector = selectedConnector();
  if (!connector) return;
  const method = byId("api-method").value;
  const path = byId("api-path").value.trim();
  const payload = { method, path };
  if (["POST", "PUT", "PATCH"].includes(method) && byId("api-body").value.trim()) {
    try {
      payload.body = JSON.parse(byId("api-body").value);
    } catch {
      setStatus("api-status", "El cuerpo debe ser JSON válido.", "error");
      return;
    }
  }
  const button = byId("api-button");
  setBusy(button, true, "Enviando…");
  setStatus("api-status", "Enviando solicitud al servicio…");
  try {
    const result = await apiFetch("/api/connectors/" + encodeURIComponent(connector.id), {
      method: "POST",
      body: JSON.stringify(payload)
    });
    byId("api-empty").hidden = true;
    byId("api-output").hidden = false;
    byId("api-output").textContent = JSON.stringify(result.data, null, 2);
    byId("api-badge").textContent = "HTTP " + result.status;
    byId("api-result-title").textContent = "Respuesta de " + connector.label;
    setStatus("api-status", "La solicitud terminó.", "success");
  } catch (error) {
    byId("api-output").hidden = false;
    byId("api-empty").hidden = true;
    byId("api-output").textContent = describeApiError(error);
    byId("api-badge").textContent = "Error";
    byId("api-result-title").textContent = "No se pudo completar la solicitud";
    setStatus("api-status", describeApiError(error), "error");
  } finally {
    setBusy(button, false);
  }
});

let elevenAudioUrl = "";
byId("eleven-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = byId("eleven-button");
  setBusy(button, true, "Generando audio…");
  setStatus("eleven-status", "ElevenLabs está preparando la voz…");
  try {
    const response = await fetch("/api/elevenlabs/tts", {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ text: byId("eleven-text").value, voiceId: byId("eleven-voice").value.trim() })
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      const error = new Error(payload.error || "No se pudo generar el audio.");
      error.status = response.status;
      throw error;
    }
    const audioBlob = await response.blob();
    if (elevenAudioUrl) URL.revokeObjectURL(elevenAudioUrl);
    elevenAudioUrl = URL.createObjectURL(audioBlob);
    byId("eleven-audio").src = elevenAudioUrl;
    byId("eleven-audio").hidden = false;
    setStatus("eleven-status", "Audio generado correctamente.", "success");
  } catch (error) {
    setStatus("eleven-status", describeApiError(error), "error");
  } finally {
    setBusy(button, false);
  }
});

let tokenValidationTimer = null;
byId("access-token").addEventListener("input", () => {
  window.clearTimeout(tokenValidationTimer);
  setTokenStatus(byId("access-token").value.trim()
    ? "Token actualizado. Verificando automáticamente…"
    : "Comprobando el acceso sin token…");
  tokenValidationTimer = window.setTimeout(loadStatus, 500);
});

byId("toggle-access-token").addEventListener("click", () => {
  const input = byId("access-token");
  const button = byId("toggle-access-token");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  button.textContent = show ? "Ocultar" : "Mostrar";
  button.setAttribute("aria-pressed", String(show));
  button.setAttribute("aria-label", show ? "Ocultar token de acceso" : "Mostrar token de acceso");
});

loadStatus();
