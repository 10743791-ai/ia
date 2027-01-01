const renderState = { enabled: false, services: [], nextCursor: null, loading: false };
const renderById = (id) => document.getElementById(id);

function renderAuthHeaders() {
  const token = renderById("access-token")?.value.trim() || "";
  return token ? { Authorization: "Bearer " + token } : {};
}

async function renderApi(path, options = {}) {
  const headers = { ...renderAuthHeaders(), ...(options.headers || {}) };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "La solicitud a Render falló (HTTP " + response.status + ").");
    error.status = response.status;
    throw error;
  }
  return data;
}

function renderErrorMessage(error) {
  if (error?.status === 401) return "Acceso no autorizado (401). Comprueba WEB_ACCESS_TOKEN en Render y en el panel.";
  if (error?.status === 403) return "Render denegó el acceso (403). Revisa los permisos de RENDER_API_KEY para este espacio de trabajo.";
  if (error?.status === 404) return "Render no encontró el servicio o la variable indicada (404). Actualiza la lista de servicios.";
  if (error?.status === 429) return "Render limitó las solicitudes (429). Espera un momento y vuelve a intentarlo.";
  if (Number(error?.status) >= 500) return "Render o el servidor están temporalmente fuera de servicio (HTTP " + error.status + "). Comprueba el estado y los registros.";
  if (!error?.status) return "No se pudo conectar con Render. Comprueba la conexión y que el servidor web esté activo.";
  return error.message || "La operación de Render no pudo completarse.";
}

function renderStatus(message, kind = "") {
  const node = renderById("render-status");
  node.textContent = message;
  node.className = "inline-status" + (kind ? " " + kind : "");
}

function renderServiceDetails(service) {
  const node = renderById("render-service-summary");
  if (!service) {
    node.textContent = "Selecciona un servicio.";
    return;
  }
  node.replaceChildren();
  const title = document.createElement("strong");
  title.textContent = service.name + " ";
  const meta = document.createElement("span");
  meta.textContent = "(" + service.type + " · " + service.id + ")";
  node.append(title, meta);
  const details = [];
  if (service.region) details.push("Región: " + service.region);
  if (service.branch) details.push("Rama: " + service.branch);
  if (service.suspended) details.push(service.suspended === "suspended" ? "Suspendido" : "No suspendido");
  if (details.length) {
    const line = document.createElement("div");
    line.textContent = details.join(" · ");
    node.append(document.createElement("br"), line);
  }
  if (service.dashboardUrl) {
    try {
      const url = new URL(service.dashboardUrl);
      if (url.protocol === "https:" && url.hostname === "dashboard.render.com") {
        const link = document.createElement("a");
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noreferrer";
        link.textContent = "Abrir servicio en Render ↗";
        node.append(document.createElement("br"), link);
      }
    } catch {
      // Ignore malformed dashboard links returned by the provider.
    }
  }
}

function renderServiceOptions(append = false) {
  const select = renderById("render-service-select");
  if (!append) select.replaceChildren();
  renderState.services.forEach((service) => {
    if ([...select.options].some((option) => option.value === service.id)) return;
    const option = document.createElement("option");
    option.value = service.id;
    option.textContent = service.name + " · " + service.type;
    select.append(option);
  });
  if (!select.value && select.options.length) select.selectedIndex = 0;
  const selected = renderState.services.find((service) => service.id === select.value);
  renderServiceDetails(selected);
  renderById("render-load-more").hidden = !renderState.nextCursor;
  if (!select.options.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No hay servicios accesibles";
    select.append(option);
  }
}

async function loadRenderServices({ append = false } = {}) {
  if (!renderState.enabled || renderState.loading) return;
  renderState.loading = true;
  const refresh = renderById("render-refresh");
  const more = renderById("render-load-more");
  refresh.disabled = true;
  more.disabled = true;
  renderStatus("Consultando los servicios de Render…");
  try {
    const query = append && renderState.nextCursor ? "?cursor=" + encodeURIComponent(renderState.nextCursor) : "";
    const result = await renderApi("/api/render/services" + query);
    renderState.services = append ? renderState.services.concat(result.services || []) : (result.services || []);
    renderState.nextCursor = result.nextCursor || null;
    renderServiceOptions(append);
    renderStatus(renderState.services.length
      ? renderState.services.length + " servicio(s) cargado(s)."
      : "No se encontraron servicios en este espacio de trabajo.", "success");
  } catch (error) {
    renderStatus(renderErrorMessage(error), "error");
  } finally {
    renderState.loading = false;
    refresh.disabled = false;
    more.disabled = false;
  }
}

async function checkRenderSetup() {
  if (!renderById("render-admin")) return;
  try {
    const health = await fetch("/api/health").then((response) => response.json());
    renderState.enabled = Boolean(health.renderEnabled);
    renderById("render-setup-hint").hidden = renderState.enabled;
    renderById("render-admin-controls").hidden = !renderState.enabled;
    if (renderState.enabled) await loadRenderServices();
    else renderStatus("Configura RENDER_API_KEY en las variables privadas de Render.");
  } catch {
    renderStatus("No se pudo comprobar la configuración de Render.", "error");
  }
}

renderById("render-service-select")?.addEventListener("change", () => {
  const service = renderState.services.find((item) => item.id === renderById("render-service-select").value);
  renderServiceDetails(service);
});
renderById("render-refresh")?.addEventListener("click", () => {
  renderState.nextCursor = null;
  loadRenderServices();
});
renderById("render-load-more")?.addEventListener("click", () => loadRenderServices({ append: true }));

renderById("render-env-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const serviceId = renderById("render-service-select").value;
  const key = renderById("render-env-key").value.trim();
  const value = renderById("render-env-value").value;
  if (!serviceId || !key || !value) {
    renderStatus("Selecciona un servicio y escribe un nombre y valor de variable.", "error");
    return;
  }
  const button = renderById("render-save");
  button.disabled = true;
  renderStatus("Guardando la variable en Render…");
  try {
    const result = await renderApi("/api/render/services/" + encodeURIComponent(serviceId) + "/env-vars/" + encodeURIComponent(key), {
      method: "PUT",
      body: JSON.stringify({ value })
    });
    renderById("render-env-value").value = "";
    renderStatus(result.message || "Variable guardada. El valor no se muestra en el panel.", "success");
  } catch (error) {
    renderStatus(renderErrorMessage(error), "error");
  } finally {
    button.disabled = false;
  }
});

renderById("render-delete-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const serviceId = renderById("render-service-select").value;
  const key = renderById("render-delete-key").value.trim();
  if (!serviceId || !key) {
    renderStatus("Selecciona un servicio y escribe el nombre exacto de la variable.", "error");
    return;
  }
  if (!window.confirm("¿Eliminar la variable " + key + " del servicio seleccionado? Esta acción no se puede deshacer desde Infinall AI.")) return;
  const button = renderById("render-delete");
  button.disabled = true;
  renderStatus("Eliminando la variable de Render…");
  try {
    const result = await renderApi("/api/render/services/" + encodeURIComponent(serviceId) + "/env-vars/" + encodeURIComponent(key), {
      method: "DELETE"
    });
    renderById("render-delete-key").value = "";
    renderStatus(result.message || "Variable eliminada.", "success");
  } catch (error) {
    renderStatus(renderErrorMessage(error), "error");
  } finally {
    button.disabled = false;
  }
});

renderById("access-token")?.addEventListener("change", () => {
  if (renderState.enabled) loadRenderServices();
});
checkRenderSetup();
