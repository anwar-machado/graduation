"use strict";

const $ = (id) => document.getElementById(id);
const nameInput = $("name");

// Mesmas regras do servidor (o servidor é quem decide de verdade)
const NAME_RE = /^[\p{L}\p{M}' .-]+$/u;

// Forma "ondulada" do selo (estilo selo de verificado)
(function buildBadge() {
  const pts = [];
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2;
    const r = 44 + 4 * Math.cos(a * 10);
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  $("badgeShape").setAttribute("d", "M" + pts.join("L") + "Z");
})();

// ---------------------------------------------------------------------------
// Adicionar ao calendário (iPhone: .ics nativo | Android: Google Calendar)
// ---------------------------------------------------------------------------
const GOOGLE_CAL =
  "https://calendar.google.com/calendar/render?action=TEMPLATE" +
  "&text=" + encodeURIComponent("Festa de Graduação 🎓") +
  "&dates=20261213T130000Z/20261213T170000Z" + // 15h–19h em Maputo (UTC+2)
  "&location=" + encodeURIComponent("Zaitoon – Galaxy, Maputo") +
  "&details=" + encodeURIComponent("Vem celebrar esta conquista connosco!");

const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);

// iPhone e computador: festa.ics (abre "Adicionar evento" no iOS; Outlook/Calendário no PC)
if (isAndroid) {
  $("btnCal").href = GOOGLE_CAL;
  $("btnCal").target = "_blank";
  $("btnCal").rel = "noopener noreferrer";
} else if (!isIOS) {
  $("altCal").href = GOOGLE_CAL;
  $("altCal").hidden = false;
}

// ---------------------------------------------------------------------------
// Painéis
// ---------------------------------------------------------------------------
let lastGoing = false;

function show(id, focusId) {
  $(id).classList.add("open");
  $(id).setAttribute("aria-hidden", "false");
  setTimeout(() => $(focusId).focus(), 400);
}

function hide(id) {
  $(id).classList.remove("open");
  $(id).setAttribute("aria-hidden", "true");
}

// A contagem é por nome: o mesmo nome atualiza a resposta, e um mesmo
// celular pode responder por várias pessoas (uma de cada vez).

function openSheet(going, name) {
  lastGoing = going;
  const first = name.split(/\s+/)[0];
  const badge = $("badge");
  badge.classList.toggle("sad", !going);
  $("btnDone").textContent = going ? "Continuar" : "Fechar";
  $("badgeIcon").setAttribute("d", going ? "M33 51 L45 63 L68 39" : "M36 50 L64 50");
  $("sheetTitle").textContent = going ? "Presença confirmada!" : "Que pena!";
  $("sheetText").textContent = going
    ? `Boa, ${first}! A tua presença ficou registada. Esperamos por ti no dia 13 de dezembro, às 15h, no Zaitoon – Galaxy! 🎓`
    : `Obrigado por avisares, ${first}. Se mudares de ideias, é só voltar aqui.`;

  show("overlay", "btnDone");
  if (going) setTimeout(launchConfetti, 350);
}

// Fecha o painel de confirmação; quem vai passa para o painel do calendário
function closeSheet() {
  if (!$("overlay").classList.contains("open")) return;
  hide("overlay");
  if (lastGoing) setTimeout(() => show("calOverlay", "btnCal"), 380);
}

function closeCal() {
  hide("calOverlay");
}

function invalid(message) {
  nameInput.classList.remove("shake");
  void nameInput.offsetWidth; // reinicia a animação
  nameInput.classList.add("shake");
  nameInput.focus();
  $("status").textContent = message;
}

async function vote(going) {
  const name = nameInput.value.replace(/\s+/g, " ").trim();
  if (!name) return invalid("Escreve o teu nome para continuar");
  if (name.length < 2 || !NAME_RE.test(name)) {
    return invalid("Usa apenas letras, espaços, hífen ou apóstrofo no nome");
  }

  $("btnYes").disabled = $("btnNo").disabled = true;
  $("status").textContent = "A enviar...";
  try {
    const res = await fetch("/api/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, going, website: $("website").value }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      $("status").textContent = data.error || "Não foi possível enviar. Tenta novamente.";
      return;
    }

    $("status").textContent = "Vais responder por mais alguém? Basta escrever outro nome.";
    nameInput.value = "";
    openSheet(going, name);
  } catch {
    $("status").textContent = "Sem ligação. Verifica a internet e tenta novamente.";
  } finally {
    $("btnYes").disabled = $("btnNo").disabled = false;
  }
}

$("btnYes").addEventListener("click", () => vote(true));
$("btnNo").addEventListener("click", () => vote(false));
nameInput.addEventListener("input", () => nameInput.classList.remove("shake"));
$("btnDone").addEventListener("click", closeSheet);
$("overlay").addEventListener("click", (e) => { if (e.target.id === "overlay") closeSheet(); });
$("btnSkip").addEventListener("click", closeCal);
$("calOverlay").addEventListener("click", (e) => { if (e.target.id === "calOverlay") closeCal(); });
// Depois de abrir o calendário, fecha o painel (o calendário abre por cima ou noutra aba)
$("btnCal").addEventListener("click", () => setTimeout(closeCal, 600));
$("altCal").addEventListener("click", () => setTimeout(closeCal, 600));
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if ($("calOverlay").classList.contains("open")) closeCal();
  else closeSheet();
});
