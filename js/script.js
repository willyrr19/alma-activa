/* ===================== DATA LAYER ===================== */
const STORE_KEYS = {
  tickets: "aa_tickets",
  counter: "aa_counter",
  encuestas: "aa_encuestas",
  sugerencias: "aa_sugerencias",
  referidos: "aa_referidos",
  referidoCounter: "aa_referido_counter",
};

const STATUS_META = {
  "Recibida": { color: "var(--recibida)", order: 1 },
  "En revisión": { color: "var(--revision)", order: 2 },
  "En proceso": { color: "var(--proceso)", order: 3 },
  "Solucionada": { color: "var(--solucionada)", order: 4 },
  "Cerrada": { color: "var(--cerrada)", order: 5 },
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function seedIfEmpty() {
  if (!localStorage.getItem(STORE_KEYS.counter)) {
    saveJSON(STORE_KEYS.counter, 245);
  }
  if (!localStorage.getItem(STORE_KEYS.tickets)) {
    const today = new Date().toISOString().slice(0, 10);
    saveJSON(STORE_KEYS.tickets, [
      {
        radicado: "PQRS-000245",
        tipo: "Reclamo",
        nombre: "Cliente de ejemplo",
        contacto: "cliente@correo.com",
        numCliente: "10045",
        descripcion: "La IA no reconoce comandos de voz en la cocina.",
        archivoNombre: "",
        fecha: today,
        estado: "En proceso",
        responsable: "Equipo de soporte",
        tiempoEstimado: "24 horas",
        ultimaActualizacion: today,
      },
    ]);
  }
  if (!localStorage.getItem(STORE_KEYS.encuestas)) saveJSON(STORE_KEYS.encuestas, []);
  if (!localStorage.getItem(STORE_KEYS.sugerencias)) saveJSON(STORE_KEYS.sugerencias, []);
  if (!localStorage.getItem(STORE_KEYS.referidos)) saveJSON(STORE_KEYS.referidos, []);
  if (!localStorage.getItem(STORE_KEYS.referidoCounter)) saveJSON(STORE_KEYS.referidoCounter, 0);
}
seedIfEmpty();

function getTickets() { return loadJSON(STORE_KEYS.tickets, []); }
function getEncuestas() { return loadJSON(STORE_KEYS.encuestas, []); }
function getSugerencias() { return loadJSON(STORE_KEYS.sugerencias, []); }
function getReferidos() { return loadJSON(STORE_KEYS.referidos, []); }

function nextRadicado() {
  const counter = loadJSON(STORE_KEYS.counter, 245) + 1;
  saveJSON(STORE_KEYS.counter, counter);
  return "PQRS-" + String(counter).padStart(6, "0");
}

function nextReferidoRadicado() {
  const counter = loadJSON(STORE_KEYS.referidoCounter, 0) + 1;
  saveJSON(STORE_KEYS.referidoCounter, counter);
  return "REF-" + String(counter).padStart(6, "0");
}

function createReferido(data) {
  const referidos = getReferidos();
  const today = new Date().toISOString().slice(0, 10);
  const referido = {
    radicado: nextReferidoRadicado(),
    estado: "Pendiente por contactar",
    fecha: today,
    ...data,
  };
  referidos.unshift(referido);
  saveJSON(STORE_KEYS.referidos, referidos);
  return referido;
}

function createTicket(data) {
  const tickets = getTickets();
  const today = new Date().toISOString().slice(0, 10);
  const ticket = {
    radicado: nextRadicado(),
    estado: "Recibida",
    responsable: "Equipo de soporte",
    tiempoEstimado: "24 horas",
    ultimaActualizacion: today,
    fecha: data.fecha || today,
    ...data,
  };
  tickets.unshift(ticket);
  saveJSON(STORE_KEYS.tickets, tickets);
  return ticket;
}

/* ===================== NAVIGATION ===================== */
function navigate(view) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  const target = document.getElementById("view-" + view);
  if (target) target.classList.add("active");
  document.querySelectorAll(".main-nav button").forEach((b) => {
    b.classList.toggle("active", b.dataset.nav === view);
  });
  document.getElementById("mainNav").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (view === "admin") renderAdmin();
  if (view === "ayuda") renderFAQ();
  if (view === "sugerencias") renderSugerencias();
  if (view === "soporte") resetSoporte();
  if (view === "referidos") applyPendingRef();
}

document.querySelectorAll("[data-nav]").forEach((el) => {
  el.addEventListener("click", () => navigate(el.dataset.nav));
});
document.getElementById("navToggle").addEventListener("click", () => {
  document.getElementById("mainNav").classList.toggle("open");
});

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add("hidden"), 2600);
}

/* ===================== ENCUESTA ===================== */
let starValue = 0;
document.querySelectorAll(".star").forEach((star) => {
  star.addEventListener("click", () => {
    starValue = Number(star.dataset.star);
    document.querySelectorAll(".star").forEach((s) => {
      s.classList.toggle("filled", Number(s.dataset.star) <= starValue);
    });
  });
});

document.querySelectorAll(".pill-radio").forEach((group) => {
  group.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    group.querySelectorAll("button").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    group.dataset.selected = btn.dataset.val;
  });
});

const npsRow = document.getElementById("npsRow");
let npsValue = null;
for (let i = 0; i <= 10; i++) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = i;
  b.addEventListener("click", () => {
    npsValue = i;
    npsRow.querySelectorAll("button").forEach((x) => x.classList.remove("selected"));
    b.classList.add("selected");
  });
  npsRow.appendChild(b);
}

function pillValue(name) {
  const group = document.querySelector(`.pill-radio[data-name="${name}"]`);
  return (group && group.dataset.selected) || null;
}

document.getElementById("encuestaForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const encuestas = getEncuestas();
  encuestas.unshift({
    fecha: new Date().toISOString().slice(0, 10),
    estrellas: starValue || null,
    wifiConexion: pillValue("wifiConexion"),
    rutinasHorario: pillValue("rutinasHorario"),
    desconexionFalla: pillValue("desconexionFalla"),
    satisfaccion: pillValue("satisfaccion"),
    solucionado: pillValue("solucionado"),
    rapidez: pillValue("rapidez"),
    explicacionInstalacion: pillValue("explicacionInstalacion"),
    sabeContacto: pillValue("sabeContacto"),
    notificacionesClaras: pillValue("notificacionesClaras"),
    claridad: pillValue("claridad"),
    reaccionRapida: pillValue("reaccionRapida"),
    alarmaError: pillValue("alarmaError"),
    valioPena: pillValue("valioPena"),
    funcion: document.getElementById("funcion").value,
    mejorar: document.getElementById("mejorar").value,
    nps: npsValue,
  });
  saveJSON(STORE_KEYS.encuestas, encuestas);
  document.getElementById("encuestaForm").classList.add("hidden");
  document.getElementById("encuestaThanks").classList.remove("hidden");
  document.getElementById("referralPrompt").classList.remove("hidden");
  toast("Encuesta enviada, ¡gracias!");
});

/* ===================== REFERIDOS (compartir desde la encuesta) ===================== */
function buildReferralUrl() {
  const nombre = document.getElementById("referidorNombre").value.trim();
  const base = location.href.split("#")[0].split("?")[0];
  const params = nombre ? `?ref=${encodeURIComponent(nombre)}` : "";
  return `${base}${params}#referidos`;
}

document.getElementById("btnShareReferido").addEventListener("click", async () => {
  const url = buildReferralUrl();
  const shareData = {
    title: "Alma-Activa",
    text: "Te recomiendo Alma-Activa, la IA para el hogar. Deja tus datos y te contactan:",
    url,
  };
  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch (e) {
      // el usuario canceló o falló el share nativo; seguimos con el fallback
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast("Enlace copiado, ¡compártelo!");
  } catch (e) {
    toast(url);
  }
});

document.getElementById("btnWaShareReferido").addEventListener("click", () => {
  const url = buildReferralUrl();
  const text = `Te recomiendo Alma-Activa, la IA para el hogar. Deja tus datos aquí y te contactan: ${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
});

/* ===================== REFERIDOS (formulario público) ===================== */
let pendingRef = new URLSearchParams(location.search).get("ref") || "";

function applyPendingRef() {
  if (pendingRef) {
    document.getElementById("referidoPor").value = pendingRef;
  }
}

document.getElementById("referidoForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const fecha = document.getElementById("referidoFecha").value;
  const referido = createReferido({
    referidoPor: document.getElementById("referidoPor").value.trim(),
    nombre: document.getElementById("referidoNombre").value,
    telefono: document.getElementById("referidoTelefono").value,
    correo: document.getElementById("referidoCorreo").value,
    fechaLlamada: fecha,
    horaLlamada: document.getElementById("referidoHora").value,
    comentario: document.getElementById("referidoComentario").value,
  });
  document.getElementById("referidoForm").classList.add("hidden");
  document.getElementById("referidoConfirmFecha").textContent = fecha;
  document.getElementById("referidoRadicado").textContent = "#" + referido.radicado;
  document.getElementById("referidoConfirm").classList.remove("hidden");
  toast("¡Solicitud registrada!");
});

/* ===================== PQRS ===================== */
let pqrsType = null;
document.getElementById("pqrsTypeGrid").addEventListener("click", (e) => {
  const btn = e.target.closest(".type-card");
  if (!btn) return;
  pqrsType = btn.dataset.type;
  document.getElementById("pqrsSelectedType").textContent = pqrsType;
  document.getElementById("pqrsStep1").classList.add("hidden");
  document.getElementById("pqrsForm").classList.remove("hidden");
  document.getElementById("pqrsFecha").value = new Date().toISOString().slice(0, 10);
});
document.getElementById("pqrsChangeType").addEventListener("click", () => {
  document.getElementById("pqrsForm").classList.add("hidden");
  document.getElementById("pqrsStep1").classList.remove("hidden");
});

document.getElementById("pqrsForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const archivo = document.getElementById("pqrsArchivo").files[0];
  const ticket = createTicket({
    tipo: pqrsType,
    nombre: document.getElementById("pqrsNombre").value,
    contacto: document.getElementById("pqrsContacto").value,
    numCliente: document.getElementById("pqrsCliente").value,
    descripcion: document.getElementById("pqrsDescripcion").value,
    archivoNombre: archivo ? archivo.name : "",
    fecha: document.getElementById("pqrsFecha").value,
  });
  document.getElementById("pqrsForm").classList.add("hidden");
  document.getElementById("pqrsRadicado").textContent = "#" + ticket.radicado;
  document.getElementById("pqrsConfirm").classList.remove("hidden");
  document.getElementById("pqrsForm").reset();
  toast("Solicitud enviada correctamente");
});

document.getElementById("pqrsGoSeguimiento").addEventListener("click", () => {
  const radicado = document.getElementById("pqrsRadicado").textContent.replace("#", "");
  navigate("seguimiento");
  document.getElementById("seguimientoInput").value = radicado;
  lookupRadicado(radicado);
});
document.getElementById("pqrsNewOne").addEventListener("click", () => {
  document.getElementById("pqrsConfirm").classList.add("hidden");
  document.getElementById("pqrsStep1").classList.remove("hidden");
});

/* ===================== SOPORTE TECNICO ===================== */
const PROBLEMS = [
  { key: "La IA no responde.", tip: "Intenta reiniciar el dispositivo y verificar la conexión a internet.", guide: ["Apaga y enciende el dispositivo principal.", "Verifica que el router esté encendido y con acceso a internet.", "Espera 1 minuto y prueba un comando simple."] },
  { key: "No reconoce mis comandos.", tip: "Verifica el volumen del micrófono y habla claramente cerca del dispositivo.", guide: ["Revisa que el micrófono no esté silenciado.", "Reduce el ruido ambiente al hablar.", "Actualiza la app a la última versión."] },
  { key: "Problemas con la conexión.", tip: "Revisa tu red Wi-Fi y la distancia entre el dispositivo y el router.", guide: ["Reinicia el router.", "Acerca el dispositivo al router.", "Olvida y vuelve a conectar la red Wi-Fi desde la app."] },
  { key: "Problemas con dispositivos del hogar.", tip: "Confirma que los dispositivos conectados estén encendidos y emparejados.", guide: ["Verifica que el dispositivo esté encendido.", "Revisa el emparejamiento en la app.", "Actualiza el firmware del dispositivo si aplica."] },
  { key: "Una función no está funcionando.", tip: "Revisa que la función esté activada en la configuración de la app.", guide: ["Abre la app y ve a Configuración > Funciones.", "Activa o reinicia la función afectada.", "Reinicia el dispositivo tras el cambio."] },
  { key: "Problemas con la aplicación.", tip: "Cierra e intenta abrir la aplicación nuevamente, o reinstálala si continúa.", guide: ["Cierra por completo la aplicación.", "Verifica que tengas la última actualización.", "Reinstala la app si el problema persiste."] },
  { key: "Otro problema.", tip: "Cuéntanos más detalles para poder ayudarte de la mejor forma.", guide: ["Describe el problema con el mayor detalle posible.", "Indica cuándo comenzó a ocurrir.", "Adjunta evidencia si es posible."] },
];

const problemListEl = document.getElementById("problemList");

function buildProblemItem(p, index) {
  const item = document.createElement("div");
  item.className = "problem-item";
  item.dataset.index = index;
  item.innerHTML = `
    <button type="button" class="problem-question">
      <span>${p.key}</span>
      <span class="problem-caret">+</span>
    </button>
    <div class="problem-body">
      <div class="problem-body-inner">
        <p class="diag-label">Problema detectado:</p>
        <p class="diag-tip">${p.tip}</p>
        <div class="diag-actions">
          <button type="button" class="btn-secondary btn-ver-guia">Ver guía</button>
          <button type="button" class="btn-secondary btn-continua">El problema continúa</button>
        </div>
        <ol class="guide-steps hidden">${p.guide.map((s) => `<li>${s}</li>`).join("")}</ol>
        <div class="continua-box hidden">
          <p class="muted">Lamentamos que el problema persista. Puedes crear una solicitud de soporte y nuestro equipo te contactará.</p>
          <button type="button" class="btn-primary btn-crear-soporte">Crear solicitud de soporte</button>
        </div>
        <form class="soporte-form hidden">
          <div class="field-row">
            <div class="field-group">
              <label>Nombre</label>
              <input type="text" class="sf-nombre" required>
            </div>
            <div class="field-group">
              <label>Correo o teléfono</label>
              <input type="text" class="sf-contacto" required>
            </div>
          </div>
          <div class="field-group">
            <label>Descripción adicional</label>
            <textarea class="sf-desc" rows="3" placeholder="Detalles adicionales (opcional)"></textarea>
          </div>
          <button type="submit" class="btn-primary">Enviar solicitud de soporte</button>
        </form>
        <div class="soporte-confirm thanks-box hidden">
          <h3>Solicitud de soporte creada</h3>
          <p>Tu número de radicado es:</p>
          <div class="radicado-box sf-radicado">#PQRS-000000</div>
          <div class="confirm-actions">
            <button type="button" class="btn-secondary btn-go-seguimiento">Ir a seguimiento</button>
          </div>
        </div>
      </div>
    </div>
  `;
  return item;
}

PROBLEMS.forEach((p, i) => problemListEl.appendChild(buildProblemItem(p, i)));

problemListEl.addEventListener("click", (e) => {
  const item = e.target.closest(".problem-item");
  if (!item) return;

  if (e.target.closest(".problem-question")) {
    const wasOpen = item.classList.contains("open");
    problemListEl.querySelectorAll(".problem-item.open").forEach((el) => el.classList.remove("open"));
    if (!wasOpen) item.classList.add("open");
    return;
  }

  if (e.target.closest(".btn-ver-guia")) {
    item.querySelector(".guide-steps").classList.toggle("hidden");
    return;
  }

  if (e.target.closest(".btn-continua")) {
    item.querySelector(".continua-box").classList.remove("hidden");
    return;
  }

  if (e.target.closest(".btn-crear-soporte")) {
    item.querySelector(".continua-box").classList.add("hidden");
    item.querySelector(".soporte-form").classList.remove("hidden");
    return;
  }

  if (e.target.closest(".btn-go-seguimiento")) {
    const radicado = item.querySelector(".sf-radicado").textContent.replace("#", "");
    navigate("seguimiento");
    document.getElementById("seguimientoInput").value = radicado;
    lookupRadicado(radicado);
    return;
  }
});

problemListEl.addEventListener("submit", (e) => {
  const form = e.target.closest(".soporte-form");
  if (!form) return;
  e.preventDefault();
  const item = form.closest(".problem-item");
  const problem = PROBLEMS[Number(item.dataset.index)];

  const ticket = createTicket({
    tipo: "Soporte técnico",
    nombre: form.querySelector(".sf-nombre").value,
    contacto: form.querySelector(".sf-contacto").value,
    numCliente: "",
    descripcion: problem.key + " " + form.querySelector(".sf-desc").value,
    archivoNombre: "",
    problemaTecnico: problem.key,
  });

  form.classList.add("hidden");
  const confirmBox = item.querySelector(".soporte-confirm");
  confirmBox.querySelector(".sf-radicado").textContent = "#" + ticket.radicado;
  confirmBox.classList.remove("hidden");
  form.reset();
  toast("Solicitud de soporte creada");
});

function resetSoporte() {
  problemListEl.querySelectorAll(".problem-item.open").forEach((el) => el.classList.remove("open"));
}

/* ===================== SEGUIMIENTO ===================== */
function lookupRadicado(raw) {
  const query = raw.trim().toUpperCase().replace("#", "").replace(/^PQRS-?/, "PQRS-");
  const normalized = query.startsWith("PQRS-") ? query : "PQRS-" + query.padStart(6, "0");
  const tickets = getTickets();
  const found = tickets.find((t) => t.radicado.toUpperCase() === normalized || t.radicado.toUpperCase() === query);

  const resultEl = document.getElementById("seguimientoResult");
  const notFoundEl = document.getElementById("seguimientoNotFound");

  if (!found) {
    resultEl.classList.add("hidden");
    notFoundEl.classList.remove("hidden");
    return;
  }
  notFoundEl.classList.add("hidden");
  const meta = STATUS_META[found.estado] || STATUS_META["Recibida"];
  const steps = ["Recibida", "En revisión", "En proceso", "Solucionada", "Cerrada"];
  resultEl.innerHTML = `
    <div class="status-card">
      <div class="status-header">
        <span class="status-dot" style="background:${meta.color}"></span>
        <span class="status-label">${found.estado}</span>
      </div>
      <p class="muted">Radicado <strong>${found.radicado}</strong> · ${found.tipo}</p>
      <div class="status-track">
        ${steps.map((s) => `<span class="seg ${STATUS_META[s].order <= meta.order ? "done" : ""}"></span>`).join("")}
      </div>
      <div class="status-grid">
        <div class="status-item"><span class="k">Última actualización</span><span class="v">${found.ultimaActualizacion}</span></div>
        <div class="status-item"><span class="k">Responsable</span><span class="v">${found.responsable}</span></div>
        <div class="status-item"><span class="k">Tiempo estimado de respuesta</span><span class="v">${found.tiempoEstimado}</span></div>
        <div class="status-item"><span class="k">Descripción</span><span class="v">${found.descripcion || "—"}</span></div>
      </div>
    </div>
  `;
  resultEl.classList.remove("hidden");
}

document.getElementById("seguimientoBtn").addEventListener("click", () => {
  const val = document.getElementById("seguimientoInput").value;
  if (val.trim()) lookupRadicado(val);
});
document.getElementById("seguimientoInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") document.getElementById("seguimientoBtn").click();
});
document.getElementById("fillExample").addEventListener("click", () => {
  document.getElementById("seguimientoInput").value = "PQRS-000245";
  lookupRadicado("PQRS-000245");
});

/* ===================== CENTRO DE AYUDA ===================== */
const FAQ_DATA = [
  { category: "Primeros pasos", items: [
    { q: "¿Cómo configurar mi IA?", a: "Descarga la app Alma-Activa, crea tu cuenta y sigue el asistente de configuración inicial para conectar tu dispositivo a la red Wi-Fi." },
    { q: "¿Cómo crear una rutina?", a: "Ve a Rutinas dentro de la app, selecciona 'Nueva rutina', elige un disparador (hora o comando) y agrega las acciones que quieres automatizar." },
  ]},
  { category: "Cocina", items: [
    { q: "¿Cómo configurar recomendaciones de comidas?", a: "En la sección Cocina, indica tus preferencias alimenticias y restricciones para recibir sugerencias personalizadas." },
    { q: "¿Cómo crear una lista de compras?", a: "Di 'agrega a la lista de compras' seguido del producto, o edítala manualmente desde la app en la sección Cocina." },
  ]},
  { category: "Limpieza", items: [
    { q: "¿Cómo programar las tareas?", a: "En Limpieza, selecciona el dispositivo, define frecuencia y horario, y guarda el programa." },
  ]},
  { category: "Lavado", items: [
    { q: "¿Cómo configurar recordatorios?", a: "Activa los recordatorios de lavado desde la sección Lavado y elige el intervalo que prefieras." },
  ]},
  { category: "Dispositivos", items: [
    { q: "¿Cómo conectar nuevos dispositivos?", a: "Ve a Dispositivos > Agregar, selecciona el tipo de dispositivo y sigue las instrucciones de emparejamiento." },
  ]},
  { category: "Cuenta", items: [
    { q: "¿Cómo cambiar mis datos?", a: "Entra a tu Perfil dentro de la app y edita tu información personal en cualquier momento." },
    { q: "¿Cómo cambiar mi contraseña?", a: "Desde Perfil > Seguridad, selecciona 'Cambiar contraseña' e ingresa tu nueva clave." },
  ]},
];

function renderFAQ(filter = "") {
  const container = document.getElementById("faqContainer");
  const q = filter.toLowerCase();
  container.innerHTML = "";
  FAQ_DATA.forEach((cat) => {
    const items = cat.items.filter((i) => !q || i.q.toLowerCase().includes(q) || i.a.toLowerCase().includes(q));
    if (!items.length) return;
    const catEl = document.createElement("div");
    catEl.className = "faq-category";
    catEl.innerHTML = `<h3>${cat.category}</h3>`;
    items.forEach((item) => {
      const itemEl = document.createElement("div");
      itemEl.className = "faq-item";
      itemEl.innerHTML = `
        <button type="button" class="faq-question">${item.q} <span class="faq-caret">+</span></button>
        <div class="faq-answer">${item.a}</div>
      `;
      itemEl.querySelector(".faq-question").addEventListener("click", () => {
        itemEl.classList.toggle("open");
      });
      catEl.appendChild(itemEl);
    });
    container.appendChild(catEl);
  });
  if (!container.children.length) {
    container.innerHTML = `<div class="empty-state">No encontramos resultados para tu búsqueda.</div>`;
  }
}
document.getElementById("faqSearch").addEventListener("input", (e) => renderFAQ(e.target.value));

/* ===================== SUGERENCIAS ===================== */
document.getElementById("sugerenciaForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const tipo = document.querySelector('.pill-radio[data-name="tipoSugerencia"]').dataset.selected || "Otro";
  const sugerencias = getSugerencias();
  sugerencias.unshift({
    texto: document.getElementById("sugerenciaTexto").value,
    tipo,
    fecha: new Date().toISOString().slice(0, 10),
  });
  saveJSON(STORE_KEYS.sugerencias, sugerencias);
  document.getElementById("sugerenciaForm").classList.add("hidden");
  document.getElementById("sugerenciaThanks").classList.remove("hidden");
  toast("¡Sugerencia enviada!");
  renderSugerencias();
});

function renderSugerencias() {
  const list = document.getElementById("sugerenciasList");
  const sugerencias = getSugerencias();
  if (!sugerencias.length) {
    list.innerHTML = `<div class="empty-state">Aún no hay sugerencias. ¡Sé el primero en compartir una idea!</div>`;
    return;
  }
  list.innerHTML = sugerencias.slice(0, 10).map((s) => `
    <div class="sugerencia-item">
      <span class="badge">${s.tipo}</span>
      <p>${s.texto}</p>
      <span class="muted">${s.fecha}</span>
    </div>
  `).join("");
}

/* ===================== ADMIN ===================== */
const BASE_STATS = {
  clientes: 1250,
  pqrsAbiertasBase: 37,
  pqrsSolucionadasBase: 1212,
  satisfaccionBase: 4.6,
  tiempoRespuesta: "4.2 h",
  npsBase: 82,
  retencion: "91%",
};

const BASE_PROBLEMAS = {
  "La IA no responde.": 42,
  "No reconoce mis comandos.": 35,
  "Problemas con la conexión.": 28,
  "Problemas con dispositivos del hogar.": 19,
  "Una función no está funcionando.": 14,
  "Problemas con la aplicación.": 11,
};
const BASE_FUNCIONES = {
  "Control de dispositivos": 33,
  "Rutinas del hogar": 27,
  "Cocina": 21,
  "Limpieza": 18,
  "Lavado": 9,
};

function renderBarList(el, dataObj) {
  const entries = Object.entries(dataObj).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = Math.max(...entries.map((e) => e[1]), 1);
  el.innerHTML = entries.map(([label, value]) => `
    <div class="bar-row">
      <div class="bar-label"><span>${label}</span><span>${value}</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${(value / max) * 100}%"></div></div>
    </div>
  `).join("") || `<div class="empty-state">Sin datos aún.</div>`;
}

function renderAdmin() {
  const tickets = getTickets();
  const encuestas = getEncuestas();
  const sugerencias = getSugerencias();
  const referidos = getReferidos();

  const abiertas = BASE_STATS.pqrsAbiertasBase + tickets.filter((t) => !["Solucionada", "Cerrada"].includes(t.estado)).length;
  const solucionadas = BASE_STATS.pqrsSolucionadasBase + tickets.filter((t) => ["Solucionada", "Cerrada"].includes(t.estado)).length;

  let satisfaccion = BASE_STATS.satisfaccionBase;
  const starRatings = encuestas.filter((e) => e.estrellas).map((e) => e.estrellas);
  if (starRatings.length) {
    const avgLive = starRatings.reduce((a, b) => a + b, 0) / starRatings.length;
    satisfaccion = ((BASE_STATS.satisfaccionBase * 200 + avgLive * starRatings.length) / (200 + starRatings.length)).toFixed(1);
  }

  let nps = BASE_STATS.npsBase;
  const npsScores = encuestas.filter((e) => e.nps !== null && e.nps !== undefined).map((e) => e.nps);
  if (npsScores.length) {
    const promoters = npsScores.filter((n) => n >= 9).length;
    const detractors = npsScores.filter((n) => n <= 6).length;
    const liveNps = Math.round(((promoters - detractors) / npsScores.length) * 100);
    nps = Math.round((BASE_STATS.npsBase * 50 + liveNps * npsScores.length) / (50 + npsScores.length));
  }

  const stats = [
    { label: "Clientes atendidos", value: BASE_STATS.clientes.toLocaleString("es-CO") },
    { label: "PQRS abiertas", value: abiertas },
    { label: "PQRS solucionadas", value: solucionadas.toLocaleString("es-CO") },
    { label: "Satisfacción promedio", value: satisfaccion + " ★" },
    { label: "Tiempo promedio de respuesta", value: BASE_STATS.tiempoRespuesta },
    { label: "NPS", value: nps },
    { label: "Tasa de retención", value: BASE_STATS.retencion },
    { label: "Referidos registrados", value: referidos.length },
  ];

  document.getElementById("statGrid").innerHTML = stats.map((s) => `
    <div class="stat-card">
      <div class="stat-value">${s.value}</div>
      <div class="stat-label">${s.label}</div>
    </div>
  `).join("");

  const pqrsPorTipo = {};
  tickets.forEach((t) => { pqrsPorTipo[t.tipo] = (pqrsPorTipo[t.tipo] || 0) + 1; });
  if (!Object.keys(pqrsPorTipo).length) {
    pqrsPorTipo["Petición"] = 0; pqrsPorTipo["Queja"] = 0; pqrsPorTipo["Reclamo"] = 0; pqrsPorTipo["Sugerencia"] = 0;
  }
  renderBarList(document.getElementById("barPqrsTipo"), pqrsPorTipo);

  const problemas = { ...BASE_PROBLEMAS };
  tickets.filter((t) => t.problemaTecnico).forEach((t) => {
    problemas[t.problemaTecnico] = (problemas[t.problemaTecnico] || 0) + 1;
  });
  renderBarList(document.getElementById("barProblemas"), problemas);

  renderBarList(document.getElementById("barFunciones"), BASE_FUNCIONES);

  const sugerenciasCount = {};
  sugerencias.forEach((s) => { sugerenciasCount[s.tipo] = (sugerenciasCount[s.tipo] || 0) + 1; });
  if (!Object.keys(sugerenciasCount).length) {
    sugerenciasCount["Nueva función"] = 0; sugerenciasCount["Mejora de una función"] = 0;
  }
  renderBarList(document.getElementById("barSugerencias"), sugerenciasCount);

  const referidoresCount = {};
  referidos.filter((r) => r.referidoPor).forEach((r) => {
    referidoresCount[r.referidoPor] = (referidoresCount[r.referidoPor] || 0) + 1;
  });
  renderBarList(document.getElementById("barReferidores"), referidoresCount);

  const tbody = document.querySelector("#requestsTable tbody");
  tbody.innerHTML = tickets.slice(0, 12).map((t) => {
    const meta = STATUS_META[t.estado] || STATUS_META["Recibida"];
    return `
      <tr>
        <td>${t.radicado}</td>
        <td>${t.tipo}</td>
        <td><span class="status-pill"><span class="dot" style="background:${meta.color}"></span>${t.estado}</span></td>
        <td>${t.fecha}</td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="4" class="empty-state">Sin solicitudes registradas.</td></tr>`;

  const referidosTbody = document.querySelector("#referidosTable tbody");
  referidosTbody.innerHTML = referidos.slice(0, 12).map((r) => `
    <tr>
      <td>${r.radicado}</td>
      <td>${r.nombre}</td>
      <td>${r.telefono}${r.correo ? " · " + r.correo : ""}</td>
      <td>${r.referidoPor || "—"}</td>
      <td>${r.fechaLlamada}${r.horaLlamada ? " " + r.horaLlamada : ""}</td>
      <td>${r.estado}</td>
    </tr>
  `).join("") || `<tr><td colspan="6" class="empty-state">Sin referidos registrados.</td></tr>`;
}

/* ===================== WHATSAPP FLOAT ===================== */
const waFabBtn = document.getElementById("waFabBtn");
const waMenu = document.getElementById("waMenu");
waFabBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  waMenu.classList.toggle("hidden");
});
document.addEventListener("click", (e) => {
  if (!waMenu.classList.contains("hidden") && !e.target.closest(".wa-float")) {
    waMenu.classList.add("hidden");
  }
});

/* ===================== INIT ===================== */
renderFAQ();
navigate(location.hash === "#referidos" || pendingRef ? "referidos" : "home");
