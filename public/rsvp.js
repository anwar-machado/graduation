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

document.querySelectorAll(".cal-link").forEach((a) => {
  if (isAndroid) {
    a.href = GOOGLE_CAL;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  // iPhone e computador: festa.ics (abre "Adicionar evento" no iOS; Outlook/Calendário no PC)
});
if (!isIOS && !isAndroid) {
  $("altCal").href = GOOGLE_CAL;
  $("altCal").hidden = false;
}

// A contagem é por nome: o mesmo nome atualiza a resposta, e um mesmo
// celular pode responder por várias pessoas (uma de cada vez).

function openSheet(going, name) {
  const first = name.split(/\s+/)[0];
  const badge = $("badge");
  badge.classList.toggle("sad", !going);
  document.querySelector(".sheet").classList.toggle("going", going); // botão do calendário só para quem vai
  $("badgeIcon").setAttribute("d", going ? "M33 51 L45 63 L68 39" : "M36 50 L64 50");
  $("sheetTitle").textContent = going ? "Presença confirmada!" : "Que pena!";
  $("sheetText").textContent = going
    ? `Boa, ${first}! A tua presença ficou registada. Esperamos por ti no dia 13 de dezembro, às 15h, no Zaitoon – Galaxy! 🎓`
    : `Obrigado por avisares, ${first}. Se mudares de ideias, é só voltar aqui.`;

  $("overlay").classList.add("open");
  $("overlay").setAttribute("aria-hidden", "false");
  if (going) setTimeout(launchConfetti, 350);
  setTimeout(() => $("btnDone").focus(), 400);
}

function closeSheet() {
  $("overlay").classList.remove("open");
  $("overlay").setAttribute("aria-hidden", "true");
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
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
