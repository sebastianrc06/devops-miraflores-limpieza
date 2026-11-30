const STORAGE_WEBHOOK_KEY = "n8n_miraflores_webhook_url";

const requestIdInput = document.getElementById("request_id");
const btnCopyUuid = document.getElementById("btnCopyUuid");
const copyLabel = document.getElementById("copyLabel");
const btnNewUuid = document.getElementById("btnNewUuid");
const distritoSelect = document.getElementById("distrito");
const sectorGroup = document.getElementById("sectorGroup");
const sectorSelect = document.getElementById("sector");
const jurisdictionNotice = document.getElementById("jurisdictionNotice");
const categoriaSelect = document.getElementById("categoria");
const categoryCards = document.querySelectorAll(".cat-card");
const referenciaInput = document.getElementById("referencia");
const refCounter = document.getElementById("refCounter");
const descripcionInput = document.getElementById("descripcion");
const descCounter = document.getElementById("descCounter");
const obstruccionInput = document.getElementById("obstruccion");
const bolsasGroup = document.getElementById("bolsasGroup");
const bolsasInput = document.getElementById("bolsas");
const btnBolsasMinus = document.getElementById("btnBolsasMinus");
const btnBolsasPlus = document.getElementById("btnBolsasPlus");
const webhookInput = document.getElementById("webhookUrl");
const clientError = document.getElementById("clientError");
const btnSubmit = document.getElementById("btnSubmit");
const httpStatusBadge = document.getElementById("httpStatusBadge");
const ticketVisual = document.getElementById("ticketVisual");
const resultOutput = document.getElementById("resultOutput");
const btnCopyJson = document.getElementById("btnCopyJson");
const form = document.getElementById("reportForm");

// Elementos de vista previa operativa
const prevPrioridad = document.getElementById("prevPrioridad");
const prevPlazo = document.getElementById("prevPlazo");
const prevCola = document.getElementById("prevCola");
const prevRiesgo = document.getElementById("prevRiesgo");
const prevReglaTexto = document.getElementById("prevReglaTexto");
const prevHuella = document.getElementById("prevHuella");

const TEST_PRESETS = {
  P01: {
    distrito: "MIRAFLORES",
    sector: "M01",
    categoria: "ACUMULACION",
    bolsas: 4,
    obstruccion: false,
    referencia: "Av. José Larco cuadra 8 frente al parque",
    descripcion: "Acumulación de cuatro bolsas de residuos domiciliarios en berma lateral."
  },
  P02: {
    distrito: "MIRAFLORES",
    sector: "M01",
    categoria: "ACUMULACION",
    bolsas: 5,
    obstruccion: false,
    referencia: "Calle Schell cuadra 3 esquina con calle Esperanza",
    descripcion: "Cinco bolsas de residuos agrupadas junto a poste de alumbrado público."
  },
  P03: {
    distrito: "MIRAFLORES",
    sector: "M01",
    categoria: "VOLUMINOSO",
    bolsas: null,
    obstruccion: true,
    referencia: "Av. Pardo cuadra 6 vereda peatonal norte",
    descripcion: "Restos de mobiliario de madera bloqueando el paso peatonal en la vereda."
  },
  P04: {
    distrito: "MIRAFLORES",
    sector: "M01",
    categoria: "VOLUMINOSO",
    bolsas: null,
    obstruccion: false,
    referencia: "Malecón Cisneros cuadra 4 zona de retiro",
    descripcion: "Colchón y enseres en desuso apoyados sin obstruir el tránsito peatonal."
  },
  P05: {
    distrito: "MIRAFLORES",
    sector: "M01",
    categoria: "OMISION_RECOJO",
    bolsas: null,
    obstruccion: false,
    referencia: "Calle Alcanfores cuadra 5 punto de acopio",
    descripcion: "No se realizó el recojo nocturno programado en el punto vecinal."
  },
  P06: {
    distrito: "SURQUILLO",
    sector: "",
    categoria: "ACUMULACION",
    bolsas: 3,
    obstruccion: false,
    referencia: "Av. Angamos Este cuadra 12 límite distrital",
    descripcion: "Reporte de prueba fuera de jurisdicción de Miraflores para validar HTTP 422."
  },
  P07: {
    distrito: "MIRAFLORES",
    sector: "M03",
    categoria: "OMISION_RECOJO",
    bolsas: null,
    obstruccion: false,
    referencia: "Av. Benavides cuadra 14 sector de prueba inactivo",
    descripcion: "Solicitud válida en sector M03 deshabilitado para verificar rechazo HTTP 422."
  }
};

function generateUuid() {
  if (crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function setCategoria(cat) {
  categoriaSelect.value = cat;
  categoryCards.forEach((card) => {
    const isMatch = card.dataset.cat === cat;
    card.classList.toggle("active", isMatch);
    const radio = card.querySelector("input[type='radio']");
    if (radio) radio.checked = isMatch;
  });
  updateDynamicFields();
}

function updateDynamicFields() {
  const esMiraflores = distritoSelect.value === "MIRAFLORES";
  sectorGroup.style.display = esMiraflores ? "block" : "none";
  jurisdictionNotice.classList.toggle("hidden", esMiraflores);

  if (!esMiraflores) {
    sectorSelect.value = "";
  } else if (!sectorSelect.value) {
    sectorSelect.value = "M01";
  }

  const esAcumulacion = categoriaSelect.value === "ACUMULACION";
  bolsasGroup.style.display = esAcumulacion ? "block" : "none";
  if (!esAcumulacion) {
    bolsasInput.value = "";
  } else if (bolsasInput.value === "") {
    bolsasInput.value = "4";
  }

  updateLivePreview();
}

function updateCounters() {
  const refLen = referenciaInput.value.trim().length;
  refCounter.textContent = `${refLen} / 120 (mín. 5)`;
  refCounter.className = "counter-pill " + (refLen === 0 ? "" : refLen >= 5 && refLen <= 120 ? "valid" : "invalid");

  const descLen = descripcionInput.value.trim().length;
  descCounter.textContent = `${descLen} / 200 (mín. 15)`;
  descCounter.className = "counter-pill " + (descLen === 0 ? "" : descLen >= 15 && descLen <= 200 ? "valid" : "invalid");

  updateLivePreview();
}

function computeRulesPreview() {
  const distrito = distritoSelect.value;
  const sector = sectorSelect.value;
  const categoria = categoriaSelect.value;
  const obstruccion = obstruccionInput.checked;
  const bolsas = categoria === "ACUMULACION" ? Number(bolsasInput.value || 0) : null;

  let prioridad = "NORMAL";
  let cola = "LIMPIEZA_PUBLICA";
  let plazo = "24 horas";
  let regla = "Regla #4: caso estándar admitido sin obstrucción ni volumen especial.";

  if (obstruccion) {
    prioridad = "URGENTE";
    cola = "COORDINACION_OPERATIVA";
    plazo = "4 horas";
    regla = "Regla #1: obstrucción peatonal activa tiene precedencia máxima (4 h).";
  } else if (categoria === "VOLUMINOSO") {
    prioridad = "PROGRAMADA";
    cola = "RECOJO_ESPECIAL";
    plazo = "48 horas";
    regla = "Regla #2: residuos voluminosos sin obstrucción van a recojo especial (48 h).";
  } else if (categoria === "ACUMULACION" && bolsas >= 5) {
    prioridad = "ALTA";
    cola = "LIMPIEZA_PUBLICA";
    plazo = "12 horas";
    regla = "Regla #3: acumulación con 5 o más bolsas requiere atención prioritaria (12 h).";
  }

  // Extra novedoso: Índice de Riesgo Operativo
  let riesgo = "BAJO";
  if (obstruccion) {
    riesgo = "CRITICO";
  } else if (categoria === "ACUMULACION" && bolsas >= 15) {
    riesgo = "ALTO";
  } else if ((categoria === "ACUMULACION" && bolsas >= 5) || categoria === "VOLUMINOSO") {
    riesgo = "MODERADO";
  }

  if (distrito !== "MIRAFLORES") {
    regla = "Alerta previa: el servidor rechazará este envío con HTTP 422 (FUERA_DE_JURISDICCION).";
  } else if (sector === "M03") {
    regla = "Alerta previa: el sector M03 está inactivo en catálogo; responderá HTTP 422 (SECTOR_NO_HABILITADO).";
  } else if (!sector) {
    regla = "Alerta previa: sector vacío en Miraflores será rechazado con HTTP 400 (DATOS_INVALIDOS).";
  }

  const refNorm = (referenciaInput.value.trim() || "SIN-REFERENCIA")
    .toUpperCase()
    .replace(/\s+/g, "-")
    .slice(0, 32);
  const huella = `${sector || distrito}|${categoria}|${refNorm}`;

  return { prioridad, cola, plazo, riesgo, regla, huella };
}

function updateLivePreview() {
  const info = computeRulesPreview();
  prevPrioridad.textContent = info.prioridad;
  prevPrioridad.className = `kpi-value badge-priority ${info.prioridad.toLowerCase()}`;
  prevPlazo.textContent = info.plazo;
  prevCola.textContent = info.cola;
  prevRiesgo.textContent = info.riesgo;
  prevRiesgo.className = `kpi-value badge-risk ${info.riesgo.toLowerCase()}`;
  prevReglaTexto.textContent = info.regla;
  prevHuella.textContent = info.huella;
}

// Eventos de UI
btnNewUuid.addEventListener("click", () => {
  requestIdInput.value = generateUuid();
});

btnCopyUuid.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(requestIdInput.value);
    copyLabel.textContent = "Copiado";
    setTimeout(() => (copyLabel.textContent = "Copiar"), 1500);
  } catch {
    requestIdInput.select();
  }
});

btnCopyJson.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(resultOutput.textContent);
    btnCopyJson.textContent = "Copiado";
    setTimeout(() => (btnCopyJson.textContent = "Copiar JSON"), 1500);
  } catch {}
});

categoryCards.forEach((card) => {
  card.addEventListener("click", () => setCategoria(card.dataset.cat));
});

btnBolsasMinus.addEventListener("click", () => {
  const curr = Number(bolsasInput.value || 1);
  if (curr > 1) {
    bolsasInput.value = String(curr - 1);
    updateLivePreview();
  }
});

btnBolsasPlus.addEventListener("click", () => {
  const curr = Number(bolsasInput.value || 1);
  if (curr < 50) {
    bolsasInput.value = String(curr + 1);
    updateLivePreview();
  }
});

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const p = TEST_PRESETS[btn.dataset.preset];
    if (!p) return;
    requestIdInput.value = generateUuid();
    distritoSelect.value = p.distrito;
    setCategoria(p.categoria);
    sectorSelect.value = p.sector;
    bolsasInput.value = p.bolsas !== null ? String(p.bolsas) : "";
    obstruccionInput.checked = p.obstruccion;
    referenciaInput.value = p.referencia;
    descripcionInput.value = p.descripcion;
    updateDynamicFields();
    updateCounters();
  });
});

distritoSelect.addEventListener("change", updateDynamicFields);
sectorSelect.addEventListener("change", updateLivePreview);
obstruccionInput.addEventListener("change", updateLivePreview);
bolsasInput.addEventListener("input", updateLivePreview);
referenciaInput.addEventListener("input", updateCounters);
descripcionInput.addEventListener("input", updateCounters);

webhookInput.addEventListener("change", () => {
  localStorage.setItem(STORAGE_WEBHOOK_KEY, webhookInput.value.trim());
});

// Inicialización
requestIdInput.value = generateUuid();
const savedWebhook = localStorage.getItem(STORAGE_WEBHOOK_KEY);
webhookInput.value = savedWebhook || "https://sebastianromero2.app.n8n.cloud/webhook/reportes-miraflores";
updateDynamicFields();
updateCounters();

function renderTicket(status, requestId, data) {
  if (status === 201 || status === 200) {
    httpStatusBadge.textContent = `HTTP ${status} · ${status === 201 ? "CREADO" : "DUPLICADO"}`;
    httpStatusBadge.className = `http-pill ${status === 201 ? "ok" : "warn"}`;
    ticketVisual.className = `ticket-visual ${status === 201 ? "success" : "warning"}`;
    ticketVisual.innerHTML = `
      <strong>${status === 201 ? "Reporte registrado correctamente" : "Reintento idempotente detectado (duplicado=true)"}</strong>
      <div class="ticket-grid">
        <div class="ticket-field"><span>Código público</span><strong>${data.codigo_reporte || "—"}</strong></div>
        <div class="ticket-field"><span>Estado</span><strong>${data.estado || "REGISTRADO"}</strong></div>
        <div class="ticket-field"><span>Prioridad / Riesgo</span><strong>${data.prioridad || "—"} · ${data.indice_riesgo_operativo || "—"}</strong></div>
        <div class="ticket-field"><span>Cola asignada</span><strong>${data.cola || "—"}</strong></div>
        <div class="ticket-field"><span>Fecha límite (Lima)</span><strong>${data.fecha_limite || "—"}</strong></div>
        <div class="ticket-field"><span>Duplicado</span><strong>${String(data.duplicado ?? (status === 200))}</strong></div>
      </div>
    `;
  } else {
    httpStatusBadge.textContent = `HTTP ${status} · RECHAZADO`;
    httpStatusBadge.className = "http-pill err";
    ticketVisual.className = "ticket-visual danger";
    ticketVisual.innerHTML = `
      <strong>${data.codigo_error || data.error || "Solicitud no admitida"}</strong>
      <p style="margin-top:4px;">${data.mensaje || data.message || "Revise los datos o el estado del servicio."}</p>
      <p style="margin-top:6px;font-size:11.5px;font-family:monospace;">UUID: ${requestId}</p>
    `;
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clientError.classList.add("hidden");
  clientError.textContent = "";

  const webhookUrl = webhookInput.value.trim();
  if (!webhookUrl) {
    clientError.textContent = "Ingrese la URL activa del Webhook de n8n.";
    clientError.classList.remove("hidden");
    return;
  }
  localStorage.setItem(STORAGE_WEBHOOK_KEY, webhookUrl);

  const distrito = distritoSelect.value;
  const categoria = categoriaSelect.value;
  const referencia = referenciaInput.value.trim();
  const descripcion = descripcionInput.value.trim();
  const obstruccion = Boolean(obstruccionInput.checked);

  let sector = null;
  if (distrito === "MIRAFLORES") {
    sector = sectorSelect.value.trim() || null;
  }

  let bolsas = null;
  if (categoria === "ACUMULACION") {
    bolsas = bolsasInput.value === "" ? null : Number(bolsasInput.value);
  }

  const payload = {
    request_id: requestIdInput.value.trim(),
    distrito,
    sector,
    categoria,
    referencia,
    descripcion,
    obstruccion,
    bolsas
  };

  btnSubmit.disabled = true;
  httpStatusBadge.textContent = "ENVIANDO...";
  httpStatusBadge.className = "http-pill idle";
  resultOutput.textContent = JSON.stringify({ enviando_payload: payload }, null, 2);

  try {
    const resp = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const text = await resp.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }

    renderTicket(resp.status, payload.request_id, parsed);
    resultOutput.textContent = JSON.stringify(
      {
        http_status: resp.status,
        request_id: payload.request_id,
        response: parsed
      },
      null,
      2
    );
  } catch (err) {
    renderTicket(503, payload.request_id, {
      codigo_error: "ERROR_PERSISTENCIA",
      mensaje: "No se pudo confirmar el registro con el servidor. Puede reintentar con el mismo UUID."
    });
    resultOutput.textContent = JSON.stringify(
      {
        http_status: 503,
        codigo_error: "ERROR_PERSISTENCIA",
        request_id: payload.request_id,
        detalle: err.message
      },
      null,
      2
    );
  } finally {
    btnSubmit.disabled = false;
  }
});