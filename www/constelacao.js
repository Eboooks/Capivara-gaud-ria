"use strict";
// Céu navegável com as estrelas do prestígio. Arraste para andar; roda, pinça ou botões para aproximar.
const Constelacao = (() => {
  const $ = id => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";
  const svg = $("ceuSvg"), janela = $("constelacao");
  let api, escolhida = "raiz", vista = { x: 0, y: 0, z: 1 }, focoAntes = null;
  const nos = new Map(), linhas = [], eternasPorId = new Map();
  let poeira = null, mundo = null, quadro = 0, chaveAntes = "";
  const estadoNo = new Map(); // última situação desenhada em cada estrela: só mexe no que mudou
  // Fundo de estrelinhas: desenhado uma vez numa tela só, em vez de centenas de peças de SVG animadas
  function desenharPoeira() {
    const r = janela.getBoundingClientRect();
    if (!r.width || (poeira.dataset.w == r.width && poeira.dataset.h == r.height)) return;
    poeira.dataset.w = r.width; poeira.dataset.h = r.height;
    const d = Math.min(2, devicePixelRatio || 1);
    poeira.width = Math.round(r.width * d); poeira.height = Math.round(r.height * d);
    const c = poeira.getContext("2d");
    c.scale(d, d);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; // sempre o mesmo céu
    const n = Math.round(r.width * r.height / 1600);
    for (let i = 0; i < n; i++) {
      c.globalAlpha = 0.12 + rnd() * 0.55;
      c.fillStyle = "#fff";
      c.beginPath(); c.arc(rnd() * r.width, rnd() * r.height, rnd() * 1.4 + 0.35, 0, 7); c.fill();
    }
  }

  const el = (tag, attrs, pai) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (pai) pai.append(n);
    return n;
  };
  const LADO = [0, 34, -30, 38, -34, 30, -32, 0, 34, -30, 36];
  const GALHO_BALANCO = [0, 22, -18, 24, -20, 18, -14];
  function posicao(u) {
    if (u.ramo < 0) return [0, 0];
    const a = (-90 + u.ramo * 360 / RAMOS.length) * Math.PI / 180;
    let r, l;
    if (u.galho) { // o galho corre ao lado do ramo, começando uma casa depois da estrela de onde sai
      r = 105 + (u.paiOrdem + 1 + u.ordem) * 92;
      l = u.lado * Math.min(190, 95 + u.ordem * 60) + GALHO_BALANCO[u.ordem % GALHO_BALANCO.length] * u.lado;
    } else { r = 105 + u.ordem * 92; l = LADO[u.ordem % LADO.length]; }
    return [Math.cos(a) * r - Math.sin(a) * l, Math.sin(a) * r + Math.cos(a) * l];
  }
  const estrela = r => Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.45 : r;
    return `${(Math.cos(a) * d).toFixed(1)},${(Math.sin(a) * d).toFixed(1)}`;
  }).join(" ");

  function montar() {
    poeira = document.createElement("canvas");
    poeira.id = "ceuPoeira";
    poeira.setAttribute("aria-hidden", "true");
    svg.before(poeira);
    mundo = el("g", {}, svg);
    const fios = el("g", { "aria-hidden": "true" }, mundo), pontos = el("g", {}, mundo);
    for (const u of ETERNAS) eternasPorId.set(u.id, u);
    for (const u of ETERNAS) {
      const [x, y] = posicao(u);
      if (u.requer) {
        const [ax, ay] = posicao(eternasPorId.get(u.requer));
        linhas.push([u, el("line", { x1: ax, y1: ay, x2: x, y2: y, class: "fio" }, fios)]);
      }
      const g = el("g", { transform: `translate(${x} ${y})`, class: "no", tabindex: "0", role: "button", id: "eterna-" + u.id }, pontos);
      if (u.ramo >= 0) g.style.setProperty("--cor", RAMOS[u.ramo][2]);
      el("circle", { r: 30, class: "area" }, g);
      el("circle", { r: 20, class: "halo" }, g);
      el("polygon", { points: estrela(u.ramo < 0 ? 24 : 12 + u.ordem) }, g);
      el("title", {}, g).textContent = u.nome;
      el("text", { y: 36 }, g).textContent = u.nome;
      g.addEventListener("click", () => escolher(u.id));
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); escolher(u.id); } });
      g.addEventListener("focus", () => escolher(u.id));
      nos.set(u.id, g);
    }
    RAMOS.forEach(([, nome, cor, estrelas], i) => {
      const a = (-90 + i * 360 / RAMOS.length) * Math.PI / 180, r = 105 + (estrelas.length - 1) * 92 + 130;
      el("text", { x: Math.cos(a) * r, y: Math.sin(a) * r, class: "ramo", fill: cor }, pontos).textContent = nome;
    });
    // nome de cada galho, logo depois da última estrela dele
    const pontaDe = new Map();
    for (const u of ETERNAS) if (u.galho && (!pontaDe.has(u.galho) || u.ordem > pontaDe.get(u.galho).ordem)) pontaDe.set(u.galho, u);
    for (const u of pontaDe.values()) {
      const [x, y] = posicao(u), a = (-90 + u.ramo * 360 / RAMOS.length) * Math.PI / 180;
      el("text", { x: x + Math.cos(a) * 85, y: y + Math.sin(a) * 85, class: "galhoNome", fill: RAMOS[u.ramo][2] }, pontos).textContent = u.grupo;
    }
  }

  let tamanho = [0, 0]; // medir a tela a cada movimento obriga o navegador a refazer o layout: mede só ao abrir e ao girar
  function medir() { const r = svg.getBoundingClientRect(); tamanho = [r.width, r.height]; svg.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`); }
  function desenharVista() {
    quadro = 0;
    if (!tamanho[0]) return;
    // a tela fica parada e o mundo é que anda: mexer só num transform não obriga a refazer o layout dos textos
    mundo.setAttribute("transform", `translate(${(tamanho[0] / 2 - vista.x * vista.z).toFixed(1)} ${(tamanho[1] / 2 - vista.y * vista.z).toFixed(1)}) scale(${vista.z.toFixed(4)})`);
    const longe = vista.z < 0.32;
    if (longe !== svg.classList.contains("longe")) svg.classList.toggle("longe", longe);
  }
  // pedidos de movimento no mesmo quadro viram um desenho só
  function aplicarVista(agora) {
    if (agora) { cancelAnimationFrame(quadro); desenharVista(); } else if (!quadro) quadro = requestAnimationFrame(desenharVista);
  }
  const zoom = f => { vista.z = Math.max(0.1, Math.min(2.2, vista.z * f)); aplicarVista(); };
  function andar(dx, dy) {
    vista.x = Math.max(-2100, Math.min(2100, vista.x - dx / vista.z));
    vista.y = Math.max(-2100, Math.min(2100, vista.y - dy / vista.z));
    aplicarVista();
  }

  // arrastar e pinçar
  const dedos = new Map();
  let andou = 0;
  svg.addEventListener("pointerdown", e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) andou = 0; });
  svg.addEventListener("pointermove", e => {
    const antes = dedos.get(e.pointerId);
    if (!antes) return;
    const outros = [...dedos].filter(([id]) => id !== e.pointerId);
    if (outros.length) {
      const [ox, oy] = outros[0][1];
      const d0 = Math.hypot(antes[0] - ox, antes[1] - oy), d1 = Math.hypot(e.clientX - ox, e.clientY - oy);
      if (d0 > 0) zoom(d1 / d0);
      andou = 99;
    } else {
      andou += Math.abs(e.clientX - antes[0]) + Math.abs(e.clientY - antes[1]);
      if (andou > 6) andar(e.clientX - antes[0], e.clientY - antes[1]);
    }
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
  });
  for (const tipo of ["pointerup", "pointercancel", "pointerleave"]) svg.addEventListener(tipo, e => dedos.delete(e.pointerId));
  svg.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : 0.89); }, { passive: false });
  svg.addEventListener("click", e => { if (andou > 6) e.stopPropagation(); }, true);

  function situacao(u, estado, tidas) {
    if (tidas.has(u.id)) return "tida";
    if (u.requer && !tidas.has(u.requer)) return "travada";
    return estado.esporas >= u.custo ? "pronta" : "cara";
  }
  function atualizar(forcar) {
    if (janela.hidden) return;
    const estado = api.estado();
    // o jogo chama isto 10 vezes por segundo: sem mudança de esporas, estrelas ou escolha, não há o que redesenhar
    const chave = `${estado.esporas}|${estado.eternas.length}|${escolhida}`;
    if (!forcar && chave === chaveAntes) return;
    chaveAntes = chave;
    const tidas = new Set(estado.eternas);
    for (const u of ETERNAS) {
      const g = nos.get(u.id), s = situacao(u, estado, tidas), classe = `no ${s}${u.id === escolhida ? " escolhida" : ""}`;
      if (estadoNo.get(u.id) === classe) continue;
      estadoNo.set(u.id, classe);
      g.setAttribute("class", classe);
      g.setAttribute("aria-label", `${u.nome}, ${s === "tida" ? "comprada" : u.custo.toLocaleString("pt-BR") + " esporas"}`);
    }
    for (const [u, l] of linhas) {
      const classe = "fio" + (tidas.has(u.id) ? " aceso" : "");
      if (l.getAttribute("class") !== classe) l.setAttribute("class", classe);
    }
    const u = eternasPorId.get(escolhida), s = situacao(u, estado, tidas);
    $("estrelaNome").textContent = u.nome;
    $("estrelaRamo").textContent = u.ramo < 0 ? "Estrela-mãe" : `${u.grupo}, estrela ${u.ordem + 1} de ${u.total}`;
    $("estrelaTexto").textContent = u.texto;
    const b = $("acender");
    b.disabled = s !== "pronta";
    b.textContent = s === "tida" ? "Já acesa" : s === "travada" ? "Acenda a estrela anterior"
      : `Acender por ${u.custo.toLocaleString("pt-BR")} ${u.custo === 1 ? "espora" : "esporas"}`;
    $("ceuEsporas").textContent = estado.esporas.toLocaleString("pt-BR");
    $("ceuAcesas").textContent = `${estado.eternas.length} de ${ETERNAS.length} estrelas`;
  }
  function escolher(id) { escolhida = id; atualizar(); }

  function abrir(depoisDaTropeada) {
    focoAntes = document.activeElement;
    janela.hidden = false;
    document.querySelector("main").inert = true;
    document.body.classList.add("noCeu");
    const r = svg.getBoundingClientRect();
    const z = Math.max(0.72, Math.min(1, Math.min(r.width, r.height) / 720));
    // em tela estreita a ficha ocupa o pé da tela: sobe o céu para a estrela-mãe ficar à vista
    const estreita = r.width < 761, pe = janela.querySelector("footer").offsetHeight;
    vista = { x: 0, y: estreita ? (pe - 70) / 2 / z : 0, z };
    $("fecharCeu").textContent = depoisDaTropeada ? "Começar a nova vida" : "Voltar pro campo";
    desenharPoeira(); medir(); aplicarVista(true); atualizar(true);
    $("fecharCeu").focus();
  }
  function fechar() {
    janela.hidden = true;
    document.querySelector("main").inert = false;
    document.body.classList.remove("noCeu");
    focoAntes?.focus?.();
  }

  return {
    iniciar(novaApi) {
      api = novaApi;
      montar();
      $("acender").addEventListener("click", () => { if (api.comprar(eternasPorId.get(escolhida))) atualizar(true); });
      $("fecharCeu").addEventListener("click", fechar);
      $("mais").addEventListener("click", () => zoom(1.25));
      $("menos").addEventListener("click", () => zoom(0.8));
      addEventListener("keydown", e => {
        if (janela.hidden) return;
        if (e.key === "Escape") fechar();
        const d = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
        if (d) { e.preventDefault(); andar(...d); }
      });
      addEventListener("resize", () => { if (janela.hidden) return; desenharPoeira(); medir(); aplicarVista(true); });
    },
    abrir, fechar, atualizar,
  };
})();
