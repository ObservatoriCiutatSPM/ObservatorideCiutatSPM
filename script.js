// --- HERO SLIDER ---

const images = document.querySelectorAll('.hero-slider .slide');
const nextBtn = document.querySelector('.next');
const prevBtn = document.querySelector('.prev');

let current = 0;

function showSlide(index) {
  images[current].classList.remove('active');

  current = index;

  if (current < 0) {
    current = images.length - 1;
  }

  if (current >= images.length) {
    current = 0;
  }

  images[current].classList.add('active');
}

nextBtn.addEventListener('click', () => {
  showSlide(current + 1);
});

prevBtn.addEventListener('click', () => {
  showSlide(current - 1);
});


// --- ARXIU DE PUBLICACIONS ---

const publicationArchive = document.getElementById("publication-archive");
const publicationList = document.getElementById("publication-list");
const publicationContent = document.getElementById("arxiu-publicacions");
const publicationClose = document.getElementById("publication-close");

function llegirDataPublicacio(item) {
  const valor = item.dataset.publicacio || item.dataset.periode || "";
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(valor)) return null;

  const iso = valor.length === 7 ? `${valor}-01` : valor;
  const data = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== iso) return null;

  const opcions = { year: "numeric", month: "long", timeZone: "UTC" };
  if (valor.length === 10) opcions.day = "numeric";

  return {
    ordre: iso,
    valor,
    etiqueta: item.dataset.publicacio
      ? (item.dataset.tipus === "actualitzacio" ? "Actualitzat" : "Publicat")
      : "Dades",
    text: new Intl.DateTimeFormat("ca", opcions).format(data)
  };
}

// Ordenem per publicació; si no es coneix, fem servir el mes de les dades, indicat com a tal.
const publicacionsOrdenades = Array.from(publicationList.children)
  .map((item, index) => ({ item, index, data: llegirDataPublicacio(item) }))
  .sort((a, b) => {
    const ordreA = a.data?.ordre || "";
    const ordreB = b.data?.ordre || "";
    return ordreB.localeCompare(ordreA) || a.index - b.index;
  });

publicacionsOrdenades.forEach(({ item, data }) => {
  const time = item.querySelector("time");
  if (data) {
    time.setAttribute("datetime", data.valor);
    time.textContent = `${data.etiqueta}: ${data.text}`;
    time.hidden = false;
  }
  publicationList.appendChild(item);
});

function revelarOrigen(origen) {
  let desplegable = origen.closest("details");
  while (desplegable) {
    desplegable.open = true;
    desplegable = desplegable.parentElement?.closest("details");
  }
}

publicationClose.addEventListener("click", (event) => {
  if (!esClicHabitual(event)) return;
  event.preventDefault();
  tancarVisor();
  publicationArchive.open = false;
  const destacats = document.getElementById("publicacions-destacades");
  if (window.location.hash !== "#publicacions-destacades") {
    window.history.pushState(null, "", "#publicacions-destacades");
  }
  destacats.focus({ preventScroll: true });
  destacats.scrollIntoView({ behavior: comportamentScroll(), block: "start" });
});


// --- FONS DE LES FINESTRES MODALS ---

const bloquejosModals = new Map();

function bloquejarFonsModal(modal) {
  if (bloquejosModals.has(modal)) return;

  const estat = { elements: [], overflow: document.body.style.overflow || "" };
  let branca = modal;

  while (branca.parentElement && branca !== document.body) {
    const pare = branca.parentElement;
    Array.from(pare.children).forEach((element) => {
      if (element === branca || element.hasAttribute("inert")) return;
      if (["SCRIPT", "STYLE", "LINK", "META"].includes(element.tagName)) return;
      element.setAttribute("inert", "");
      estat.elements.push(element);
    });
    branca = pare;
  }

  document.body.style.overflow = "hidden";
  bloquejosModals.set(modal, estat);
}

function alliberarFonsModal(modal) {
  const estat = bloquejosModals.get(modal);
  if (!estat) return;

  estat.elements.forEach((element) => element.removeAttribute("inert"));
  document.body.style.overflow = estat.overflow;
  bloquejosModals.delete(modal);
}


// --- POWER BI VIEWER ---

const cards = document.querySelectorAll("[data-panel]");
const viewer = document.getElementById("dashboard-viewer");
const frame = document.getElementById("dashboard-frame");
const electionSwitcher = document.getElementById("election-switcher");
const electionButtons = electionSwitcher.querySelectorAll("button[data-election]");
const rotateMessage = document.getElementById("rotate-message");
const rotateCancel = document.getElementById("rotate-cancel");
const viewerTitle = document.getElementById("viewer-title");
const viewerDescription = document.getElementById("viewer-description");
const viewerBack = document.getElementById("viewer-back");
const viewerBackLabel = document.getElementById("viewer-back-label");
const viewerShare = document.getElementById("viewer-share");
const shareStatus = document.getElementById("viewer-share-status");
const shareFallback = document.getElementById("viewer-share-fallback");
const shareInput = document.getElementById("viewer-share-url");
const ambits = document.getElementById("ambits-tematics");

const panells = new Map();
let panellActiu = null;
let origenRetorn = ambits;
let enllacOrigenPanell = null;

// Els identificadors data-panel es mantenen encara que canviï el títol o la URL del BI.
cards.forEach((card) => {
  if (!card.dataset.src || panells.has(card.dataset.panel)) return;

  panells.set(card.dataset.panel, {
    src: card.dataset.src,
    titol: (card.querySelector("[data-panel-title]") || card.querySelector("h3") || card).textContent.trim(),
    descripcio: card.querySelector("p")?.textContent.trim() || "",
    origen: card.closest("[data-viewer-origin]") || ambits
  });
});

electionButtons.forEach((button) => {
  const tipus = button.dataset.election;
  const card = Array.from(cards).find((card) => card.dataset.panel === `eleccions-${tipus}`);

  panells.set(`eleccions-${tipus}`, {
    src: button.dataset.src,
    titol: `Eleccions ${button.textContent.trim().toLowerCase()}`,
    descripcio: tipus === "municipals"
      ? "Informació sobre les eleccions municipals."
      : "Resultats de les eleccions generals.",
    eleccio: tipus,
    origen: card?.closest("[data-viewer-origin]") || ambits
  });
});

function esMobil() {
  return window.matchMedia("(max-width: 1000px)").matches;
}

function esVertical() {
  return window.matchMedia("(orientation: portrait)").matches;
}

function comportamentScroll() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function esClicHabitual(event) {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

function actualitzarOrientacio() {
  if (viewer.classList.contains("hidden")) return;

  const demanarGir = esMobil() && esVertical();
  const jaEsMostrava = rotateMessage.style.display === "flex";
  frame.style.display = demanarGir ? "none" : "block";
  rotateMessage.style.display = demanarGir ? "flex" : "none";

  if (demanarGir) {
    bloquejarFonsModal(rotateMessage);
    if (!jaEsMostrava) rotateCancel.focus({ preventScroll: true });
  } else {
    alliberarFonsModal(rotateMessage);
  }
}

function anarAlVisor() {
  const mobil = esMobil();

  if (mobil && esVertical()) return;

  const destiScroll = mobil ? frame : viewer;
  const destiFocus = mobil ? frame : viewerTitle;

  destiFocus.focus({ preventScroll: true });

  destiScroll.scrollIntoView({
    behavior: comportamentScroll(),
    block: "start"
  });
}

function actualitzarAdreca(fragment, substituir = false) {
  const estat = { observatoriOrigen: origenRetorn.id };
  if (substituir || window.location.hash === fragment) {
    window.history.replaceState(estat, "", fragment);
  } else {
    window.history.pushState(estat, "", fragment);
  }
}

function obrirPanell(id, { origen, activador, actualitzarURL = true, desplacar = true } = {}) {
  const panell = panells.get(id);
  if (!panell) return false;

  panellActiu = id;
  origenRetorn = origen || panell.origen;
  if (activador !== undefined) enllacOrigenPanell = activador;
  else if (!actualitzarURL) enllacOrigenPanell = null;
  viewerBack.href = `#${origenRetorn.id}`;
  viewerBackLabel.textContent = origenRetorn.dataset.viewerOrigin;
  viewerTitle.textContent = panell.titol;
  viewerDescription.textContent = panell.descripcio;
  viewerDescription.classList.toggle("hidden", !panell.descripcio);
  frame.title = `${panell.titol} · Observatori de Ciutat`;
  shareStatus.textContent = "";
  shareFallback.classList.add("hidden");

  electionSwitcher.classList.toggle("hidden", !panell.eleccio);
  electionButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.election === panell.eleccio));
  });

  // Canviar el títol o prémer l'opció activa no recarrega el mateix informe.
  if (frame.getAttribute("src") !== panell.src) {
    frame.src = panell.src;
  }

  viewer.classList.remove("hidden");
  actualitzarOrientacio();
  if (actualitzarURL) actualitzarAdreca(`#panell-${id}`);
  if (desplacar) anarAlVisor();
  return true;
}

function tancarVisor() {
  viewer.classList.add("hidden");

  if (document.fullscreenElement === viewer) {
  document.exitFullscreen().catch(() => {});
}

alliberarFonsModal(viewer);

  frame.removeAttribute("src");
  frame.style.display = "block";
  rotateMessage.style.display = "none";
  alliberarFonsModal(rotateMessage);
  shareFallback.classList.add("hidden");
  shareStatus.textContent = "";
  panellActiu = null;
}

function tornarAlOrigen(substituirAdreca = false) {
  tancarVisor();
  revelarOrigen(origenRetorn);
  actualitzarAdreca(`#${origenRetorn.id}`, substituirAdreca);
  origenRetorn.focus({ preventScroll: true });
  origenRetorn.scrollIntoView({ behavior: comportamentScroll(), block: "start" });
}

// Cancel·lar l'avís retorna a l'enllaç que ha obert el panell.
function cancelarOberturaPanell() {
  const desti = enllacOrigenPanell?.isConnected ? enllacOrigenPanell : origenRetorn;
  tancarVisor();
  revelarOrigen(origenRetorn);
  actualitzarAdreca(`#${origenRetorn.id}`, true);
  desti.focus({ preventScroll: true });
  desti.scrollIntoView({ behavior: comportamentScroll(), block: "nearest" });
}

rotateCancel.addEventListener("click", cancelarOberturaPanell);

document.addEventListener("keydown", (event) => {
  if (rotateMessage.style.display !== "flex") return;
  if (event.key === "Escape") {
    event.preventDefault();
    cancelarOberturaPanell();
  } else if (event.key === "Tab") {
    event.preventDefault();
    rotateCancel.focus({ preventScroll: true });
  }
});

cards.forEach((card) => {
  card.addEventListener("click", (event) => {
    if (!esClicHabitual(event) || !panells.has(card.dataset.panel)) return;

    event.preventDefault();
    obrirPanell(card.dataset.panel, {
      origen: card.closest("[data-viewer-origin]") || ambits,
      activador: card
    });
  });
});

electionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    obrirPanell(`eleccions-${button.dataset.election}`, {
      origen: origenRetorn,
      desplacar: false
    });
  });
});

viewerBack.addEventListener("click", (event) => {
  if (!esClicHabitual(event)) return;
  event.preventDefault();
  tornarAlOrigen();
});

viewerShare.addEventListener("click", async () => {
  if (!panellActiu) return;

  const id = panellActiu;
  const url = new URL(window.location.href);
  url.hash = `panell-${id}`;

  try {
    await navigator.clipboard.writeText(url.href);
    if (panellActiu !== id) return;
    shareFallback.classList.add("hidden");
    shareStatus.textContent = "Enllaç copiat. Ja el pots compartir.";
  } catch {
    if (panellActiu !== id) return;
    shareInput.value = url.href;
    shareFallback.classList.remove("hidden");
    shareInput.focus();
    shareInput.select();
    shareStatus.textContent = "Selecciona i copia aquest enllaç per compartir el panell.";
  }
});

function obrirDesDeAdreca() {
  const prefix = "#panell-";
  const fragment = window.location.hash;
  const id = fragment.startsWith(prefix) ? fragment.slice(prefix.length) : "";

  if (!panells.has(id)) {
    tancarVisor();
    if (fragment === "#arxiu-publicacions") {
      revelarOrigen(publicationContent);
      publicationContent.focus({ preventScroll: true });
      publicationContent.scrollIntoView({ behavior: comportamentScroll(), block: "start" });
    }
    return false;
  }

  const origenDesat = document.getElementById(window.history.state?.observatoriOrigen || "");
  return obrirPanell(id, {
    origen: origenDesat?.hasAttribute("data-viewer-origin") ? origenDesat : undefined,
    actualitzarURL: false
  });
}

// Els enllaços compartits i els botons Enrere/Endavant obren el panell corresponent.
window.addEventListener("hashchange", obrirDesDeAdreca);

if (obrirDesDeAdreca()) {
  const panellInicial = panellActiu;
  window.addEventListener("load", () => {
    if (panellActiu === panellInicial) anarAlVisor();
  }, { once: true });
}

// --- CANVI D'ORIENTACIÓ ---

window.addEventListener("orientationchange", () => {
  setTimeout(() => {
    if (viewer.classList.contains("hidden")) return;

    if (esMobil() && esVertical()) {
      // En tornar a vertical, tanquem el visor i tornem a la secció d'origen.
      tornarAlOrigen(true);
    } else {
      actualitzarOrientacio();
      anarAlVisor();
    }
  }, 500);
});


// --- CONSENTIMENT I GOOGLE ANALYTICS ---

window.dataLayer = window.dataLayer || [];

function gtag() {
  window.dataLayer.push(arguments);
}

window.gtag = gtag;

gtag("consent", "default", {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  wait_for_update: 500
});

const cookieBanner = document.getElementById("cookie-banner");
const cookieAccept = document.getElementById("cookie-accept");
const cookieReject = document.getElementById("cookie-reject");

let googleAnalyticsLoaded = false;


// --- CARREGAR GOOGLE ANALYTICS ---

function carregarGoogleAnalytics() {

  if (googleAnalyticsLoaded) return;

  googleAnalyticsLoaded = true;

  const script = document.createElement("script");

  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=G-0EEJSHDC0L";

  document.head.appendChild(script);

  gtag("js", new Date());
  gtag("config", "G-0EEJSHDC0L");
}


// --- ACCEPTAR COOKIES ---

function acceptarCookies() {

  localStorage.setItem("cookieConsent", "accepted");

  cookieBanner.style.display = "none";

  gtag("consent", "update", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied"
  });

  carregarGoogleAnalytics();
}


// --- REBUTJAR COOKIES ---

function rebutjarCookies() {

  localStorage.setItem("cookieConsent", "rejected");

  cookieBanner.style.display = "none";
}


// --- BOTONS ---

cookieAccept.addEventListener("click", acceptarCookies);
cookieReject.addEventListener("click", rebutjarCookies);


// --- CONSENTIMENT GUARDAT ---

const cookieConsent = localStorage.getItem("cookieConsent");

if (cookieConsent === "accepted") {

  cookieBanner.style.display = "none";

  gtag("consent", "update", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied"
  });

  carregarGoogleAnalytics();
}

if (cookieConsent === "rejected") {

  cookieBanner.style.display = "none";
}


// --- MODAL AVÍS LEGAL ---

const legalModal = document.getElementById("legal-modal");
const legalDialog = document.querySelector(".legal-modal-content");
const legalModalClose = document.querySelector(".legal-modal-close");
const legalModalOverlay = document.querySelector(".legal-modal-overlay");
const legalFrame = document.getElementById("legal-modal-frame");
let legalActivador = null;
let documentLegalAmbTeclat = null;

function documentLegal() {
  try {
    return legalFrame.contentDocument;
  } catch {
    return null;
  }
}

function obrirLegal(link) {
  legalActivador = link;
  const titol = link.textContent.trim();
  const url = link.getAttribute("href");
  legalDialog.setAttribute("aria-label", titol);
  legalFrame.title = titol;
  if (legalFrame.getAttribute("src") !== url) legalFrame.src = url;

  legalModal.classList.add("active");
  legalModal.setAttribute("aria-hidden", "false");
  bloquejarFonsModal(legalModal);
  legalModalClose.focus({ preventScroll: true });
}

function tancarLegal() {
  if (!legalModal.classList.contains("active")) return;
  legalModal.classList.remove("active");
  legalModal.setAttribute("aria-hidden", "true");
  alliberarFonsModal(legalModal);
  if (legalActivador?.isConnected) legalActivador.focus({ preventScroll: true });
}

function teclatLegal(event) {
  if (!legalModal.classList.contains("active")) return;

  if (event.key === "Escape") {
    event.preventDefault();
    tancarLegal();
    return;
  }

  if (event.key !== "Tab") return;

  const doc = documentLegal();
  const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const interns = Array.from(doc?.querySelectorAll(selector) || [])
    .filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
  const elements = [legalModalClose, ...interns];
  const actiu = document.activeElement === legalFrame ? doc?.activeElement : document.activeElement;
  const index = elements.indexOf(actiu);
  const seguent = event.shiftKey
    ? (index <= 0 ? elements.length - 1 : index - 1)
    : (index + 1) % elements.length;

  event.preventDefault();
  elements[seguent].focus();
}

function connectarTeclatLegal() {
  const doc = documentLegal();
  if (!doc || doc === documentLegalAmbTeclat) return;
  documentLegalAmbTeclat?.removeEventListener("keydown", teclatLegal);
  doc.addEventListener("keydown", teclatLegal);
  documentLegalAmbTeclat = doc;
}

document.querySelector(".footer-legal").querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (!esClicHabitual(event)) return;
    event.preventDefault();
    obrirLegal(link);
  });
});

legalModalClose.addEventListener("click", tancarLegal);
legalModalOverlay.addEventListener("click", tancarLegal);
document.addEventListener("keydown", teclatLegal);
legalFrame.addEventListener("load", connectarTeclatLegal);
connectarTeclatLegal();


// --- FILTRE DE PUBLICACIONS ---

const publicationFilter = document.getElementById("publication-filter");
const publicationFilterStatus = document.getElementById("publication-filter-status");

function filtrarPublicacions() {
  const tipus = publicationFilter.value;
  let visibles = 0;

  Array.from(publicationList.children).forEach((item) => {
    const mostrar = tipus === "totes" || item.dataset.tipus === tipus;

    item.hidden = !mostrar;

    if (mostrar) visibles++;
  });

  publicationFilterStatus.textContent = visibles === 0
    ? "No hi ha publicacions d’aquest tipus."
    : `${visibles} ${visibles === 1 ? "resultat" : "resultats"}`;
}

publicationFilter.addEventListener("change", filtrarPublicacions);

filtrarPublicacions();

// --- PANTALLA COMPLETA DEL VISOR ---

const fullscreenButton = document.getElementById("viewer-fullscreen");
let visorEnPantallaCompleta = false;
let canviantPantallaCompleta = false;

if (typeof viewer.requestFullscreen === "function" && document.fullscreenEnabled) {
  fullscreenButton.classList.remove("hidden");
}

fullscreenButton.addEventListener("click", async () => {
  if (canviantPantallaCompleta || viewer.classList.contains("hidden")) return;

  canviantPantallaCompleta = true;
  shareStatus.textContent = "";

  try {
    if (document.fullscreenElement === viewer) {
      await document.exitFullscreen();
    } else {
      await viewer.requestFullscreen({ navigationUI: "hide" });
    }
  } catch {
    shareStatus.textContent =
      "No s’ha pogut canviar el mode de pantalla en aquest navegador.";
  } finally {
    canviantPantallaCompleta = false;
  }
});

document.addEventListener("fullscreenchange", () => {
  const ampliat = document.fullscreenElement === viewer;
  const destiBoto = ampliat
  ? frame.parentElement
  : document.querySelector(".viewer-header");

destiBoto.appendChild(fullscreenButton);
  const etiqueta = ampliat
    ? "Surt de pantalla completa"
    : "Pantalla completa";

  fullscreenButton.textContent = ampliat ? "×" : "⛶";
  fullscreenButton.setAttribute("aria-label", etiqueta);
  fullscreenButton.title = etiqueta;

  if (ampliat && viewer.classList.contains("hidden")) {
    document.exitFullscreen().catch(() => {});
    return;
  }

  if (ampliat) {
    bloquejarFonsModal(viewer);
    fullscreenButton.focus({ preventScroll: true });
  } else if (visorEnPantallaCompleta) {
    alliberarFonsModal(viewer);

    if (!viewer.classList.contains("hidden")) {
      anarAlVisor();
      fullscreenButton.focus({ preventScroll: true });
    }
  }

  visorEnPantallaCompleta = ampliat;
});