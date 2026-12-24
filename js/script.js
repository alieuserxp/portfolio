// Quadro fixo: troca a lâmina que aparece dentro dele
const raiz = document.documentElement;
const quadro = document.querySelector(".quadro");
const telas = [...quadro.querySelectorAll(".tela")];
const menu = document.querySelector(".topo nav");
const semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const barra = document.querySelector(".barra");
const puxador = barra.firstElementChild;
const botao = document.querySelector(".abre-menu");
const DURACAO = 750;
let atual = 0;
let limpar = () => {};

// Em lâminas longas, quem rola é o miolo; a etiqueta fica parada
const rolo = (tela = telas[atual]) => tela.querySelector(".rolo") ?? tela;

/* ---------- Trocar de lâmina ---------- */

function mostrar(i, parte) {
  if (i < 0 || i >= telas.length || i === atual) return;
  limpar();
  const sai = telas[atual];
  const entra = telas[i];
  const lado = i > atual ? 1 : -1;
  const comFoco = sai.contains(document.activeElement);
  atual = i;

  sai.classList.remove("atual");
  entra.classList.add("atual");
  irPara(entra, parte, "instant");
  if (comFoco) {
    entra.tabIndex = -1;
    entra.focus({ preventScroll: true });
  }
  marcarMenu();
  desenharBarra();
  if (!semMovimento) passar(sai, entra, lado);
}

// A lâmina nova entra de lado e empurra a anterior para fora
function passar(sai, entra, lado) {
  const folha = document.createElement("div");
  folha.className = "passagem";
  quadro.prepend(folha);
  sai.classList.add("saindo");

  const tempo = { duration: DURACAO, easing: "cubic-bezier(0.65, 0, 0.15, 1)", fill: "both" };
  const fora = `translateX(${lado * 100}%)`;
  const animacoes = [
    entra.animate([{ transform: fora }, { transform: "none" }], tempo),
    folha.animate([{ transform: fora }, { transform: "none" }], tempo),
    folha.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], {
      duration: DURACAO + 250,
      fill: "both",
    }),
    sai.animate(
      [
        { transform: "none", opacity: 1 },
        { opacity: 0, offset: 0.6 },
        { transform: `translateX(${lado * -40}%)`, opacity: 0 },
      ],
      tempo,
    ),
  ];
  limpar = () => {
    animacoes.forEach((a) => a.cancel());
    folha.remove();
    sai.classList.remove("saindo");
    limpar = () => {};
  };
  animacoes[2].onfinish = () => limpar();
}

/* ---------- Barra de rolagem ---------- */

function desenharBarra() {
  const r = rolo();
  const sobra = r.scrollHeight - r.clientHeight;
  barra.classList.toggle("ativa", sobra > 2);
  if (sobra <= 2) return;
  const trilho = barra.clientHeight;
  const altura = Math.max(36, (trilho * r.clientHeight) / r.scrollHeight);
  puxador.style.height = `${altura}px`;
  puxador.style.transform = `translateY(${(r.scrollTop / sobra) * (trilho - altura)}px)`;
}

telas.forEach((t) => rolo(t).addEventListener("scroll", desenharBarra, { passive: true }));
addEventListener("resize", desenharBarra);
addEventListener("load", desenharBarra);
document.fonts.ready.then(desenharBarra);

// Arrastar o puxador, ou clicar no trilho para ir até aquele ponto
barra.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  const r = rolo();
  const curso = barra.clientHeight - puxador.offsetHeight;
  const topo = barra.getBoundingClientRect().top;
  const pega = e.target === puxador ? e.clientY - puxador.getBoundingClientRect().top : puxador.offsetHeight / 2;
  const mover = (ev) => {
    r.scrollTop = ((ev.clientY - topo - pega) / curso) * (r.scrollHeight - r.clientHeight);
  };
  const soltar = () => {
    barra.classList.remove("puxando");
    barra.removeEventListener("pointermove", mover);
  };
  barra.classList.add("puxando");
  barra.setPointerCapture(e.pointerId);
  barra.addEventListener("pointermove", mover);
  barra.addEventListener("pointerup", soltar, { once: true });
  barra.addEventListener("pointercancel", soltar, { once: true });
  mover(e);
});

/* ---------- Menu do celular ---------- */

function abrirMenu(aberto) {
  menu.classList.toggle("aberto", aberto);
  botao.setAttribute("aria-expanded", aberto);
}
botao.addEventListener("click", () => abrirMenu(!menu.classList.contains("aberto")));
document.addEventListener("click", (e) => {
  if (botao.contains(e.target)) return;
  if (e.target.closest("a") || !menu.contains(e.target)) abrirMenu(false);
});

/* ---------- Endereços e menu ---------- */

// Um endereço pode ser uma lâmina (#sistemas) ou uma parte dela (#p3-2)
function achar(hash) {
  const alvo = hash.length > 1 && document.getElementById(hash.slice(1));
  const i = alvo ? telas.indexOf(alvo.closest(".tela")) : -1;
  return { i, parte: alvo && alvo !== telas[i] ? alvo : null };
}

function irPara(tela, parte, behavior = semMovimento ? "instant" : "smooth") {
  const r = rolo(tela);
  const margem = parte ? parseFloat(getComputedStyle(parte).scrollMarginTop) : 0;
  const top = parte
    ? parte.getBoundingClientRect().top - r.getBoundingClientRect().top + r.scrollTop - margem
    : 0;
  r.scrollTo({ top, behavior });
}

function abrir(hash) {
  const { i, parte } = achar(hash);
  if (i === atual) irPara(telas[i], parte);
  else mostrar(i, parte);
}

function marcarMenu() {
  menu.querySelectorAll('a[href^="#"]').forEach((a) => {
    if (a.hash === `#${telas[atual].id}`) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
}

function andar(passo) {
  const proxima = telas[atual + passo];
  if (!proxima) return;
  history.replaceState(null, "", `#${proxima.id}`);
  mostrar(atual + passo);
}

document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey || achar(link.hash).i < 0) return;
  e.preventDefault();
  if (link.hash !== location.hash) history.pushState(null, "", link.hash);
  abrir(link.hash);
});
addEventListener("popstate", () => abrir(location.hash || `#${telas[0].id}`));

/* ---------- Teclado, roda do mouse e toque ---------- */

addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (menu.classList.contains("aberto")) {
    if (e.key !== "Escape") return;
    abrirMenu(false);
    return botao.focus();
  }
  if (e.target.matches("input")) return;
  if (e.key === "ArrowRight") andar(1);
  if (e.key === "ArrowLeft") andar(-1);
  const lado = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (!lado) return;
  e.preventDefault();
  const destino = proximaVista(lado);
  if (destino === "livre") rolo().scrollBy({ top: lado * 120, behavior: "smooth" });
  else if (destino !== null) rolo().scrollTo({ top: destino, behavior: "smooth" });
});

// Para onde a rolagem deve ir: a posição da próxima vista, "livre" se ainda há
// texto para ler nesta, ou null se a lâmina acabou
function proximaVista(lado) {
  const r = rolo();
  const vistas = [...r.querySelectorAll(".vista")];
  const topo = r.scrollTop;
  const altura = r.clientHeight;
  const i = Math.max(0, vistas.findLastIndex((v) => v.offsetTop <= topo + 6));
  const v = vistas[i];
  if (!v) return null;

  if (lado > 0) {
    if (v.offsetTop + v.offsetHeight - (topo + altura) > 6) return "livre";
    return vistas[i + 1]?.offsetTop ?? null;
  }
  if (topo - v.offsetTop > 6) return v.offsetHeight > altura + 6 ? "livre" : v.offsetTop;
  const antes = vistas[i - 1];
  return antes ? antes.offsetTop + Math.max(0, antes.offsetHeight - altura) : null;
}

// Um gesto da roda, uma vista. Acabaram as vistas, passa para a próxima lâmina
let ultimoGiro = 0;
let livreEm = 0;
addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey) return;
    const agora = performance.now();
    const giro = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const mesmoGesto = agora - ultimoGiro < 120;
    ultimoGiro = agora;
    if (agora < livreEm || (mesmoGesto && agora < livreEm + 600)) return e.preventDefault();
    if (Math.abs(giro) < 4) return;

    const destino = proximaVista(Math.sign(giro));
    if (destino === "livre") return;
    e.preventDefault();
    livreEm = agora + DURACAO;
    if (destino === null) andar(Math.sign(giro));
    else rolo().scrollTo({ top: destino, behavior: semMovimento ? "instant" : "smooth" });
  },
  { passive: false },
);

let toque = null;
quadro.addEventListener("touchstart", (e) => (toque = e.touches[0]), { passive: true });
quadro.addEventListener(
  "touchend",
  (e) => {
    if (!toque) return;
    const x = e.changedTouches[0].clientX - toque.clientX;
    const y = e.changedTouches[0].clientY - toque.clientY;
    toque = null;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) andar(x < 0 ? 1 : -1);
  },
  { passive: true },
);

/* ---------- Abertura: só na chegada ao site ---------- */

async function abertura() {
  // Espera as fontes, no máximo 1,5 s, para o nome já surgir na letra certa
  await Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 1500))]);
  raiz.classList.remove("abrindo");
  try {
    sessionStorage.setItem("aberto", "1");
  } catch {}

  const surgir = (el, delay, duration, de = {}, extra = {}) =>
    el.animate([{ opacity: 0, ...de }, { opacity: 1 }], {
      delay,
      duration,
      easing: "cubic-bezier(0.22, 0.8, 0.24, 1)",
      fill: "backwards",
      ...extra,
    });

  surgir(document.querySelector(".fundo"), 0, 2000);
  surgir(quadro, 500, 1600, { transform: "scale(0.985)" });
  surgir(document.querySelector(".topo"), 1700, 1600);

  const itens = telas[atual].querySelectorAll(
    ".caso-numero, .assinatura > *, .sumario, .sumario > *, .vista:not(.capa) > *",
  );
  itens.forEach((el, i) => {
    const espera = 1100 + i * 190;
    if (el.matches(".sumario")) {
      // O fio se desenha da esquerda para a direita
      surgir(el, espera, 2100, { transform: "scaleX(0)" }, { pseudoElement: "::before" });
    } else if (el.matches(".titulo")) {
      // O nome é revelado como uma luz que passa
      const luz = {
        maskImage: "linear-gradient(100deg, #000 40%, transparent 60%)",
        maskSize: "260% 100%",
        maskRepeat: "no-repeat",
      };
      el.animate(
        [
          { ...luz, maskPosition: "100% 0", opacity: 0 },
          { ...luz, maskPosition: "0% 0", opacity: 1 },
        ],
        { delay: espera, duration: 2250, easing: "ease-out", fill: "backwards" },
      );
    } else {
      surgir(el, espera, 1500, { transform: "translateY(14px)", filter: "blur(5px)" });
    }
  });
}

const chegada = achar(location.hash);
if (chegada.i >= 0) {
  telas[atual].classList.remove("atual");
  atual = chegada.i;
  telas[atual].classList.add("atual");
  irPara(telas[atual], chegada.parte, "instant");
}
marcarMenu();
desenharBarra();
if (raiz.classList.contains("abrindo") && !semMovimento) abertura();
else raiz.classList.remove("abrindo");
