const modelUiState = { providers: [], loading: false };
const modelById = (id) => document.getElementById(id);

function modelAuthHeaders() {
  const token = modelById("access-token")?.value.trim() || "";
  return token ? { Authorization: "Bearer " + token } : {};
}

async function modelApi(path, options = {}) {
  const headers = { ...modelAuthHeaders(), ...(options.headers || {}) };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(path, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error || "La solicitud falló (HTTP " + response.status + ").");
    error.status = response.status;
    throw error;
  }
  return payload;
}

function modelErrorMessage(error) {
  if (error?.status === 401) return "El token de acceso falta o no coincide con WEB_ACCESS_TOKEN en Render.";
  if (error?.status === 403) return "El servidor denegó esta operación (403). Comprueba los permisos de acceso.";
  if (error?.status === 404) return "No se encontró el recurso del proveedor (404). Actualiza el catálogo e inténtalo otra vez.";
  if (error?.status === 429) return "El proveedor limitó las solicitudes (429). Espera un momento antes de volver a intentarlo.";
  if (Number(error?.status) >= 500) return "El servidor o el proveedor tuvo un error (HTTP " + error.status + "). Revisa los registros y vuelve a intentarlo.";
  if (!error?.status) return "No se pudo conectar con el servidor. Comprueba tu conexión.";
  return error.message || "No se pudo completar la solicitud al modelo.";
}

function modelStatus(message, kind = "") {
  const node = modelById("model-status");
  node.textContent = message;
  node.className = "inline-status" + (kind ? " " + kind : "");
}

function updateModelOptions() {
  const providerSelect = modelById("model-provider");
  const modelSelect = modelById("model-name");
  const provider = modelUiState.providers.find((item) => item.id === providerSelect.value);
  modelSelect.replaceChildren();
  if (!provider || !provider.models?.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No hay modelos disponibles";
    modelSelect.append(option);
    modelSelect.disabled = true;
    modelById("model-send").disabled = true;
    modelById("models-summary").textContent = provider?.message || "Configura una clave API para cargar modelos.";
    return;
  }
  provider.models.forEach((model) => {
    const option = document.createElement("option");
    option.value = model.id;
    option.textContent = model.name === model.id ? model.id : model.name + " · " + model.id;
    modelSelect.append(option);
  });
  modelSelect.disabled = false;
  modelById("model-send").disabled = false;
  modelById("models-summary").textContent = provider.models.length + " modelo(s) disponibles en " + provider.label + ".";
}

async function loadModelCatalog() {
  if (modelUiState.loading) return;
  const token = modelById("access-token")?.value.trim() || "";
  if (!token) {
    modelById("model-provider").disabled = true;
    modelById("model-name").disabled = true;
    modelById("model-send").disabled = true;
    modelById("models-summary").textContent = "El catálogo está protegido. Introduce el token WEB_ACCESS_TOKEN de Render.";
    modelById("model-config-note").textContent = "Gemini puede estar configurado en el servidor; para consultar sus modelos necesitas el token de acceso del servidor, no la clave GEMINI_API_KEY.";
    modelStatus("Pega el valor de WEB_ACCESS_TOKEN en «Acceso del servidor» y pulsa «Actualizar modelos».", "error");
    return;
  }
  modelUiState.loading = true;
  const refresh = modelById("models-refresh");
  refresh.disabled = true;
  modelStatus("Consultando los catálogos de modelos…");
  modelById("model-send").disabled = true;
  try {
    const result = await modelApi("/api/models");
    modelUiState.providers = result.providers || [];
    const select = modelById("model-provider");
    const previousProvider = select.value;
    select.replaceChildren();
    modelUiState.providers.forEach((provider) => {
      const option = document.createElement("option");
      option.value = provider.id;
      option.textContent = provider.label + (provider.enabled ? "" : " · falta clave");
      option.disabled = !provider.enabled || !provider.models?.length;
      select.append(option);
    });
    const available = modelUiState.providers.filter((provider) => provider.enabled && provider.models?.length);
    if (!available.length) {
      select.disabled = true;
      const note = modelUiState.providers.map((provider) => provider.message).filter(Boolean).join(" ");
      modelById("models-summary").textContent = "No hay catálogos disponibles.";
      modelById("model-config-note").textContent = note || "Configura las claves de tus proveedores en Render.";
      modelStatus("Añade al menos una clave API de OpenAI, Gemini u OpenRouter en Render.", "error");
      modelById("model-name").replaceChildren();
      modelById("model-name").disabled = true;
      return;
    }
    select.disabled = false;
    if (available.some((provider) => provider.id === previousProvider)) select.value = previousProvider;
    else select.value = available[0].id;
    modelById("model-config-note").textContent =
      "Claves configuradas: " + available.map((provider) => provider.label).join(", ") +
      ". Añade otras claves en Render para habilitar más proveedores.";
    updateModelOptions();
    modelStatus("Catálogo actualizado. Selecciona un proveedor y un modelo.", "success");
  } catch (error) {
    modelStatus(modelErrorMessage(error), "error");
    modelById("models-summary").textContent = "No se pudo cargar el catálogo.";
  } finally {
    modelUiState.loading = false;
    refresh.disabled = false;
  }
}

modelById("model-provider")?.addEventListener("change", updateModelOptions);
modelById("models-refresh")?.addEventListener("click", loadModelCatalog);

modelById("model-chat-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const provider = modelById("model-provider").value;
  const model = modelById("model-name").value;
  const prompt = modelById("model-prompt").value.trim();
  if (!provider || !model || !prompt) {
    modelStatus("Selecciona un proveedor, un modelo y escribe tu mensaje.", "error");
    return;
  }
  const button = modelById("model-send");
  button.disabled = true;
  button.textContent = "Consultando modelo…";
  modelById("model-result").hidden = true;
  modelStatus("Enviando la solicitud al proveedor seleccionado…");
  try {
    const result = await modelApi("/api/chat", {
      method: "POST", body: JSON.stringify({ provider, model, prompt })
    });
    modelById("model-answer").textContent = result.answer;
    const selectedProvider = modelUiState.providers.find((item) => item.id === result.provider);
    modelById("model-result-heading").textContent = "RESPUESTA · " + (selectedProvider?.label || result.provider) + " · " + result.model;
    modelById("model-result").hidden = false;
    modelStatus("Respuesta recibida correctamente.", "success");
  } catch (error) {
    modelStatus(modelErrorMessage(error), "error");
  } finally {
    button.disabled = !modelById("model-name").value;
    button.textContent = "Enviar al modelo →";
  }
});

modelById("access-token")?.addEventListener("change", loadModelCatalog);
loadModelCatalog();
