/* ===== Config ===== */
const WEDDING_DATE = new Date("2027-07-04T16:00:00-03:00");
const PIX_KEY = "julia.felipe.casamento@gmail.com";

/* URL do Google Apps Script que recebe as confirmações e grava na planilha.
   Siga o passo a passo no README (seção "Coletar confirmações no Google Sheets")
   e cole aqui a URL que termina em /exec. Enquanto estiver vazio, as
   confirmações ficam salvas apenas no navegador (localStorage) como backup. */
const SHEETS_URL = "https://script.google.com/macros/s/AKfycbyWFVQg7nDxCNb_OCaeq-3ddBZapTEvq2-FjRfZFDYgK56fstnFvBheqA68pajwYDZsNA/exec";

/* Lista de presentes com sistema de COTAS.
   - valorCota: valor de CADA cota (o que o convidado paga).
   - cotas: em quantas partes o presente foi dividido (total).
   - restam: quantas cotas ainda faltam (atualize à mão quando receber um Pix).
   - priority: true marca os itens mais desejados com um selo.
   - img: troque pela sua foto, ex: "img/cama.jpg".

   Como o site é estático (GitHub Pages), a contagem NÃO muda sozinha.
   Quando receber uma contribuição, diminua "restam" e dê push. */
const GIFTS = [
  { nome: "Cama de casal box",      valorCota: 150, cotas: 10, restam: 10, img: "img/cama.jpg",         priority: true },
  { nome: "Geladeira frost free",   valorCota: 200, cotas: 10, restam: 10, img: "img/geladeira.jpg",    priority: true },
  { nome: "Máquina de lavar",       valorCota: 180, cotas: 10, restam: 10, img: "img/maquina-lavar.jpg", priority: true },
  { nome: "Fogão 5 bocas",          valorCota: 120, cotas: 10, restam: 10, img: "img/fogao.jpg",        priority: false },
  { nome: "Micro-ondas",            valorCota: 100, cotas: 10, restam: 10, img: "img/microondas.jpg",   priority: false },
  { nome: "Jogo de panelas",        valorCota: 90,  cotas: 10, restam: 10, img: "img/panelas.jpg",      priority: false },
  { nome: "Jogo de cama casal",     valorCota: 80,  cotas: 10, restam: 10, img: "img/jogo-cama.jpg",    priority: false },
  { nome: "Jogo de jantar",         valorCota: 100, cotas: 10, restam: 10, img: "img/jogo-jantar.jpg",  priority: false },
  { nome: "Cota para a Lua de Mel", valorCota: 150, cotas: 10, restam: 10, img: "img/lua-de-mel.jpg",   priority: true },
];

/* ===== Loader ===== */
window.addEventListener("load", () => {
  setTimeout(() => document.getElementById("loader").classList.add("hide"), 700);
});

/* ===== Navbar scroll + mobile menu ===== */
const nav = document.getElementById("nav");
const navLinks = document.getElementById("navLinks");
const navToggle = document.getElementById("navToggle");
const backToTop = document.getElementById("backToTop");

function onScroll() {
  const y = window.scrollY;
  nav.classList.toggle("scrolled", y > 60);
  backToTop.classList.toggle("show", y > 500);
}
window.addEventListener("scroll", onScroll);
onScroll();

navToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
navLinks.querySelectorAll("a").forEach(a =>
  a.addEventListener("click", () => navLinks.classList.remove("open"))
);

/* ===== Countdown ===== */
const cd = {
  d: document.getElementById("cdDays"),
  h: document.getElementById("cdHours"),
  m: document.getElementById("cdMin"),
  s: document.getElementById("cdSec"),
};
function pad(n){ return String(n).padStart(2, "0"); }
function tick() {
  const diff = WEDDING_DATE - new Date();
  if (diff <= 0) {
    cd.d.textContent = cd.h.textContent = cd.m.textContent = cd.s.textContent = "00";
    document.querySelector(".countdown__sub").textContent = "Chegou o grande dia! 💜";
    return;
  }
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  cd.d.textContent = pad(days);
  cd.h.textContent = pad(hours);
  cd.m.textContent = pad(mins);
  cd.s.textContent = pad(secs);
}
tick();
setInterval(tick, 1000);

/* ===== Gallery =====
   Fotos do casal. Suba os arquivos na pasta "img" do repositório e liste os
   caminhos aqui. Ex: "img/casal1.jpg". Pode adicionar ou remover quantas quiser. */
const photos = [
  "img/galeria1.jpg",
  "img/galeria2.jpg",
  "img/galeria3.jpg",
  "img/galeria4.jpg",
  "img/galeria5.jpg",
  "img/galeria6.jpg",
  "img/galeria7.jpg",
  "img/galeria8.jpg",
];
const galleryGrid = document.getElementById("galleryGrid");
photos.forEach((src, i) => {
  const fig = document.createElement("figure");
  fig.className = "reveal";
  fig.innerHTML = `<img loading="lazy" decoding="async" src="${src}" alt="Julia e Felipe - foto ${i + 1}" onerror="this.closest('figure').style.display='none'" />`;
  galleryGrid.appendChild(fig);
});

/* ===== Scroll reveal ===== */
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add("in");
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

/* ===== Gifts render ===== */
const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const giftsGrid = document.getElementById("giftsGrid");

/* Se a foto do presente não existir em img/, mostra a orquídea no lugar. */
const GIFT_PLACEHOLDER = '<svg class="sprig" viewBox="0 0 440 500" aria-hidden="true"><use href="#sprig"/></svg>';

function renderGifts(lista) {
  giftsGrid.innerHTML = "";
  lista.forEach((g) => {
    const isCota = g.cotas > 1;
    const pagas = g.cotas - g.restam;
    const pct = g.cotas > 0 ? Math.round((pagas / g.cotas) * 100) : 0;
    const esgotado = g.restam <= 0;

    const progressHtml = isCota
      ? `
        <div class="gift__progress"><span style="width:${pct}%"></span></div>
        <p class="gift__count">${esgotado ? "Presente completo! 💜" : `Restam: ${g.restam} de ${g.cotas}`}</p>
      `
      : `
        <p class="gift__count" style="margin-top:14px;">${esgotado ? "Presente já adquirido! 💜" : "Item único · Disponível"}</p>
      `;

    const card = document.createElement("div");
    card.className = "gift__card reveal" + (esgotado ? " gift__card--done" : "");
    card.innerHTML = `
      ${g.priority ? '<span class="gift__badge" title="Item mais desejado">★</span>' : ""}
      <div class="gift__photo"><img loading="lazy" src="${g.img}" alt="${g.nome}" onerror="this.outerHTML=GIFT_PLACEHOLDER" /></div>
      <h3>${g.nome}</h3>
      <p class="gift__price">${BRL.format(g.valorCota)}</p>
      ${progressHtml}
      <button class="btn btn--outline" data-pix data-gift="${g.nome}" data-cota="${g.valorCota}" data-is-cota="${isCota}" ${esgotado ? "disabled" : ""}>
        ${esgotado ? "Concluído" : "Fazer Pix"}
      </button>
    `;
    giftsGrid.appendChild(card);
    io.observe(card); // aplica a animação de reveal aos cards criados
  });
}

/* Mostra primeiro os valores locais (fallback) e, se a planilha responder,
   substitui pelos números atualizados de lá. */
renderGifts(GIFTS);

if (SHEETS_URL) {
  fetch(SHEETS_URL)
    .then((r) => r.json())
    .then((data) => {
      if (data && data.result === "ok" && Array.isArray(data.gifts) && data.gifts.length) {
        renderGifts(data.gifts);
      }
    })
    .catch(() => { /* mantém os valores locais se a planilha falhar */ });
}

/* ===== RSVP: acompanhantes e envio ===== */
const form = document.getElementById("rsvpForm");
const feedback = document.getElementById("rsvpFeedback");
const companionsField = document.getElementById("companionsField");
const companionsList = document.getElementById("companionsList");
const companionsCount = document.getElementById("companionsCount");
const btnAddCompanion = document.getElementById("btnAddCompanion");

function updateCompanionCount() {
  const count = companionsList.querySelectorAll(".companion__row").length;
  if (count === 0) {
    companionsCount.innerHTML = "Total confirmado: <strong>1 pessoa</strong> (apenas você)";
  } else if (count === 1) {
    companionsCount.innerHTML = "Total confirmado: <strong>2 pessoas</strong> (você + 1 acompanhante)";
  } else {
    companionsCount.innerHTML = `Total confirmado: <strong>${count + 1} pessoas</strong> (você + ${count} acompanhantes)`;
  }
}

// Alterna exibição de acompanhantes se a pessoa não for comparecer
form.querySelectorAll('input[name="presenca"]').forEach((radio) => {
  radio.addEventListener("change", (e) => {
    if (e.target.value === "nao") {
      companionsField.style.display = "none";
    } else {
      companionsField.style.display = "";
    }
  });
});

// Adicionar campo de acompanhante / filho
btnAddCompanion.addEventListener("click", () => {
  const row = document.createElement("div");
  row.className = "companion__row";
  row.innerHTML = `
    <input type="text" name="acompanhante" placeholder="Nome completo do acompanhante ou filho" required />
    <button type="button" class="companion__remove" title="Remover acompanhante" aria-label="Remover acompanhante">&times;</button>
  `;
  row.querySelector(".companion__remove").addEventListener("click", () => {
    row.remove();
    updateCompanionCount();
  });
  companionsList.appendChild(row);
  updateCompanionCount();
  row.querySelector("input").focus();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = form.querySelector('button[type="submit"]');
  const nome = document.getElementById("nome").value.trim();
  const presenca = form.querySelector('input[name="presenca"]:checked').value;
  const mensagem = document.getElementById("mensagem").value.trim();

  // Coleta lista de acompanhantes
  const companionInputs = companionsList.querySelectorAll('input[name="acompanhante"]');
  const companionNames = Array.from(companionInputs)
    .map(inp => inp.value.trim())
    .filter(val => val.length > 0);

  const totalPessoas = presenca === "sim" ? (1 + companionNames.length) : 0;
  const acompanhantes = presenca === "sim" ? companionNames.join(", ") : "";

  const dados = {
    nome,
    presenca,
    totalPessoas,
    acompanhantes,
    mensagem,
    data: new Date().toISOString()
  };

  // Backup local (caso a planilha falhe ou ainda não esteja configurada).
  const list = JSON.parse(localStorage.getItem("rsvp") || "[]");
  list.push(dados);
  localStorage.setItem("rsvp", JSON.stringify(list));

  const primeiroNome = nome.split(" ")[0];
  const sucesso = () => {
    if (presenca === "sim") {
      feedback.textContent = companionNames.length > 0
        ? `Obrigado, ${primeiroNome}! Presença confirmada para ${totalPessoas} pessoas. 💜`
        : `Obrigado, ${primeiroNome}! Sua presença foi confirmada. 💜`;
    } else {
      feedback.textContent = `Que pena, ${primeiroNome}. Sentiremos sua falta, obrigado por avisar.`;
    }
    form.reset();
    companionsList.innerHTML = "";
    updateCompanionCount();
    companionsField.style.display = "";
  };

  // Sem planilha configurada: só o backup local.
  if (!SHEETS_URL) { sucesso(); return; }

  // Envia para o Google Sheets.
  btn.disabled = true;
  feedback.textContent = "Enviando...";
  try {
    await fetch(SHEETS_URL, {
      method: "POST",
      mode: "no-cors", // Apps Script não devolve CORS; o envio ocorre mesmo assim.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(dados),
    });
    sucesso();
  } catch (err) {
    feedback.textContent = "Não foi possível enviar agora. Tente novamente em instantes.";
  } finally {
    btn.disabled = false;
  }
});

/* ===== Pix modal ===== */
const modal = document.getElementById("pixModal");
const pixItem = document.getElementById("pixItem");
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-pix]");
  if (!btn || btn.disabled) return;
  const gift = btn.getAttribute("data-gift");
  const cota = btn.getAttribute("data-cota");
  const isCota = btn.getAttribute("data-is-cota") === "true";
  if (gift) {
    const sufixo = isCota ? " por cota" : "";
    const valor = cota ? ` · ${BRL.format(Number(cota))}${sufixo}` : "";
    pixItem.textContent = `${gift}${valor}`;
    pixItem.style.display = "block";
  } else {
    pixItem.style.display = "none";
  }
  modal.classList.add("open");
});
document.getElementById("pixClose").addEventListener("click", () => modal.classList.remove("open"));
modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("open"); });
document.getElementById("pixKey").textContent = PIX_KEY;
document.getElementById("pixCopy").addEventListener("click", async (e) => {
  try {
    await navigator.clipboard.writeText(PIX_KEY);
    e.target.textContent = "Copiado!";
    setTimeout(() => (e.target.textContent = "Copiar"), 1800);
  } catch {
    e.target.textContent = "Copie manualmente";
  }
});
