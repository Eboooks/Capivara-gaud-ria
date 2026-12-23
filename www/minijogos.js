"use strict";
// Os três minijogos: cevar o mate, gineteada e jogo da tava.
const Minijogos = (() => {
  const $ = id => document.getElementById(id);
  const { h } = Janela;
  let api, quadro = 0;

  const parar = () => { cancelAnimationFrame(quadro); quadro = 0; };
  // laço próprio: os minijogos precisam andar mesmo com as animações desligadas
  function laco(passo) {
    let antes = null;
    const volta = agora => {
      const dt = antes === null ? 0 : Math.min(0.05, (agora - antes) / 1000);
      antes = agora;
      if (passo(dt) !== false) quadro = requestAnimationFrame(volta);
    };
    parar();
    quadro = requestAnimationFrame(volta);
  }
  const restam = id => Math.max(0, Math.ceil(((api.estado().espera[id] || 0) - Date.now()) / 1000));
  function gastarVez(jogo) {
    api.estado().espera[jogo.id] = Date.now() + jogo.espera * 1000;
    api.salvar();
  }
  const resultado = () => h("p", { class: "desfecho", role: "status" });

  // ---------- Cevar o mate ----------
  function cevar(jogo) {
    const nivel = h("i"), graus = h("strong", {}, "20 °C"), fim = resultado();
    const botao = h("button", { type: "button", class: "acao grande", id: "jogoAcao" }, "Botar a chaleira no fogo");
    let temperatura = 20, rodando = false, chiou = 0;
    const ritmo = 9 + Math.random() * 7;
    function encerrar(ferveu) {
      parar(); rodando = false; botao.disabled = true;
      const nota = ferveu ? "ruim" : notaAgua(temperatura), estado = api.estado();
      if (nota === "ponto") { api.ligarEfeito("cps", 3, 60, "Mate no ponto: produção 3x"); fim.textContent = "No ponto! Produção 3x por um minuto."; }
      else if (nota === "bom") { api.ligarEfeito("cps", 2, 40, "Mate bem cevado: produção 2x"); fim.textContent = "Bem bom. Produção 2x por um tempo."; }
      else fim.textContent = ferveu ? "Ferveu! Queimou a erva." : temperatura < 70 ? "Água fria: mate lavado." : "Passou do ponto: erva queimada.";
      if (nota !== "ruim") estado.cevadas++;
      Som.toca(nota === "ruim" ? "erro" : "acerto");
      api.atualizar(); api.salvar();
    }
    botao.addEventListener("click", () => {
      if (rodando) return encerrar(false);
      rodando = true; gastarVez(jogo);
      botao.textContent = "Tirar do fogo";
      laco(dt => {
        temperatura += ritmo * (0.8 + temperatura / 250) * dt;
        nivel.style.height = Math.min(100, temperatura) + "%";
        graus.textContent = Math.round(temperatura) + " °C";
        chiou += dt;
        if (temperatura > 55 && chiou > 0.18) { chiou = 0; Som.toca("fervura"); }
        if (temperatura >= 100) { encerrar(true); return false; }
        return rodando;
      });
    });
    return [h("p", {}, "O bom é entre 70 e 80 graus. Cravando 75, o mate sai perfeito."),
      h("div", { class: "termometro" }, h("span", { class: "alvo" }), nivel), graus, botao, fim];
  }

  // ---------- Gineteada ----------
  // A física fica separada da tela para poder ser testada
  const novaMontaria = () => ({ pos: 0, vel: 0, vento: 0.5, troca: 0.8, tempo: 0, caiu: false });
  function passoMontaria(m, dt, acaso = Math.random) {
    m.tempo += dt; m.troca -= dt;
    const forca = 0.7 + m.tempo * 0.09; // o cavalo vai ficando mais brabo
    if (m.troca <= 0) { m.troca = 0.45 + acaso() * 0.6; m.vento = (acaso() < 0.5 ? -1 : 1) * forca * (0.5 + acaso() * 0.5); }
    m.vel += (m.vento + m.pos * 1.1 - m.vel * 0.9) * dt;
    m.pos += m.vel * dt;
    if (Math.abs(m.pos) >= 1) m.caiu = true;
  }
  const puxar = (m, lado) => { m.vel += lado * 0.45; };
  function gineteada(jogo) {
    const marca = h("i"), relogio = h("strong", {}, "10,0 s"), fim = resultado(), bicho = h("div", { class: "potro" });
    bicho.innerHTML = `<svg viewBox="0 0 120 100" aria-hidden="true"><g stroke="#2a1a0e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M30 66l-8 26M46 68l2 26M72 68l-4 26M86 64l12 24" fill="none" stroke="#5d3216" stroke-width="7"/><path d="M26 56c-14 0-18 12-22 22" fill="none" stroke="#2a1a0e" stroke-width="7"/><ellipse cx="56" cy="58" rx="34" ry="18" fill="#8a4a22"/><path d="M74 52l18-32 14 8-18 34z" fill="#8a4a22"/><ellipse cx="104" cy="28" rx="14" ry="9" transform="rotate(30 104 28)" fill="#8a4a22"/><path d="M94 20l1-12 7 9z" fill="#8a4a22"/><path d="M74 50l17-32" fill="none" stroke="#2a1a0e" stroke-width="7"/><path d="M46 44l4-22h16l4 22z" fill="#b92d25"/><circle cx="58" cy="15" r="9" fill="#c98f68"/><path d="M43 9h30M50 9V2h16v7" fill="#241c18" stroke-width="5"/><path d="M62 30l18-6" fill="none" stroke="#f6f3ea" stroke-width="6"/></g></svg>`;
    const esq = h("button", { type: "button", class: "acao grande puxa" }, "◀ Puxa"), dir = h("button", { type: "button", class: "acao grande puxa" }, "Puxa ▶");
    const montar = h("button", { type: "button", class: "acao grande", id: "jogoAcao" }, "Montar");
    const controles = h("div", { class: "controles", hidden: true }, esq, dir);
    let m = novaMontaria(), rodando = false, galope = 0;
    const toque = lado => e => { e.preventDefault(); if (rodando) puxar(m, lado); };
    for (const [b, lado] of [[esq, -1], [dir, 1]]) {
      b.addEventListener("pointerdown", toque(lado));
      b.addEventListener("click", e => { if (e.detail === 0) toque(lado)(e); }); // teclado
    }
    const setas = e => {
      if (!rodando || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault(); puxar(m, e.key === "ArrowLeft" ? -1 : 1);
    };
    function encerrar() {
      parar(); rodando = false; controles.hidden = true; removeEventListener("keydown", setas);
      const estado = api.estado(), fracao = Math.min(1, m.tempo / 10);
      const premio = mates(estado, 1200 * fracao * fracao);
      api.ganhar(premio);
      if (!m.caiu) estado.ginetes++;
      fim.textContent = (m.caiu ? `Foi pro chão com ${m.tempo.toFixed(1).replace(".", ",")} segundos.` : "Aguentou a gineteada inteira!") + ` +${api.fmt(premio)} mates`;
      Som.toca(m.caiu ? "erro" : "acerto");
      api.atualizar(); api.salvar();
    }
    montar.addEventListener("click", () => {
      montar.hidden = true; controles.hidden = false; rodando = true; gastarVez(jogo);
      addEventListener("keydown", setas);
      laco(dt => {
        passoMontaria(m, dt);
        marca.style.left = 50 + Math.max(-1, Math.min(1, m.pos)) * 50 + "%";
        bicho.style.transform = `rotate(${m.pos * 24}deg) translateY(${Math.abs(Math.sin(m.tempo * 11)) * -8}px)`;
        relogio.textContent = Math.max(0, 10 - m.tempo).toFixed(1).replace(".", ",") + " s";
        galope += dt;
        if (galope > 0.42) { galope = 0; Som.toca("galope"); }
        if (m.caiu || m.tempo >= 10) { encerrar(); return false; }
        return true;
      });
    });
    return [h("p", {}, "Puxa pro lado contrário pra manter o marcador no meio. No computador, as setas também valem."),
      bicho, h("div", { class: "equilibrio" }, marca), relogio, montar, controles, fim];
  }

  // ---------- Jogo da tava ----------
  function tava(jogo) {
    const marca = h("i"), fim = resultado();
    const osso = h("div", { class: "tava" }, h("span", {}, "tava"));
    const apostas = [0.05, 0.1, 0.25].map((fatia, i) => h("button", { type: "button", class: "aposta", "aria-pressed": i === 0 }, ""));
    const botao = h("button", { type: "button", class: "acao grande", id: "jogoAcao" }, "Pegar o osso");
    let fatia = 0.05, forca = 0, sentido = 1, mirando = false;
    function rotular() {
      apostas.forEach((b, i) => {
        const estado = api.estado(), fatiaI = [0.05, 0.1, 0.25][i], valor = valorAposta(estado, fatiaI);
        const noTeto = valor < Math.floor(estado.saldo * fatiaI);
        b.textContent = `${noTeto ? "Teto" : [5, 10, 25][i] + "%"} (${api.fmt(valor)})`;
      });
    }
    apostas.forEach((b, i) => b.addEventListener("click", () => {
      fatia = [0.05, 0.1, 0.25][i];
      apostas.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    }));
    rotular();
    function jogar() {
      parar(); mirando = false; botao.disabled = true;
      const estado = api.estado(), aposta = valorAposta(estado, fatia);
      const caiu = sortearTava(forca);
      // o que sai da tava mexe no saldo, mas não conta como mate cevado (senão apostar daria prestígio)
      if (caiu === "sorte") { estado.saldo += aposta; estado.tavas++; }
      else if (caiu === "culo") estado.saldo -= aposta;
      osso.className = "tava jogada " + caiu;
      osso.firstChild.textContent = { sorte: "SORTE", culo: "CULO", nada: "nada" }[caiu];
      fim.textContent = caiu === "sorte" ? `Deu sorte! +${api.fmt(aposta)} mates` : caiu === "culo" ? `Deu culo. −${api.fmt(aposta)} mates` : "Caiu de lado: ninguém leva nada.";
      Som.toca("osso");
      setTimeout(() => Som.toca(caiu === "culo" ? "erro" : "acerto"), 450);
      api.atualizar(); api.salvar();
    }
    botao.addEventListener("click", () => {
      if (mirando) return jogar();
      if (valorAposta(api.estado(), fatia) < 1) { fim.textContent = "Sem mates pra apostar."; return; }
      mirando = true; gastarVez(jogo);
      apostas.forEach(b => (b.disabled = true));
      botao.textContent = "Jogar!";
      laco(dt => {
        forca += sentido * dt * 120;
        if (forca >= 100) { forca = 100; sentido = -1; }
        if (forca <= 0) { forca = 0; sentido = 1; }
        marca.style.left = forca + "%";
        return mirando;
      });
    });
    return [h("p", {}, "Sorte paga o dobro, culo leva a aposta e de lado não vale. Parar a força na faixa marcada melhora a mão."),
      h("div", { class: "apostas" }, ...apostas), osso, h("div", { class: "forca" }, h("span", { class: "alvo" }), marca), botao, fim,
      h("p", { class: "nota" }, "Aposta só mates do jogo.")];
  }

  const MONTAR = { mate: cevar, gineteada, tava };
  function abrir(id) {
    const jogo = JOGOS.find(j => j.id === id), estado = api.estado();
    if (!estado.jogos.includes(id) || restam(id)) return;
    Janela.abrir({ nome: jogo.nome, conteudo: MONTAR[id](jogo), aoSair: () => { parar(); api.atualizar(); } });
  }
  function abrirTrava(id) {
    const estado = api.estado();
    if (estado.jogos.includes(id) || estado.rapaduras < 1) return;
    estado.rapaduras--; estado.jogos.push(id);
    api.faiscas($("jogo-" + id), 18, "#c98a3a");
    Som.toca("estrela");
    api.atualizar(); api.salvar();
  }

  // Os cartões da aba Jogos
  const cartoes = new Map();
  function iniciar(a) {
    api = a;
    for (const j of JOGOS) {
      const situacao = h("span", { class: "situacao" });
      const botao = h("button", { type: "button", class: "cartaoJogo", id: "jogo-" + j.id }, h("b", {}, j.nome), h("span", {}, j.texto), h("span", { class: "nota" }, j.premio), situacao);
      botao.addEventListener("click", () => (api.estado().jogos.includes(j.id) ? abrir(j.id) : abrirTrava(j.id)));
      $("jogos").append(botao);
      cartoes.set(j.id, { botao, situacao });
    }
  }
  // quantos jogos estão prontos para jogar (para o aviso na aba)
  const prontos = () => JOGOS.filter(j => api.estado().jogos.includes(j.id) && !restam(j.id)).length;
  function atualizar() {
    const estado = api.estado();
    for (const j of JOGOS) {
      const { botao, situacao } = cartoes.get(j.id), aberto = estado.jogos.includes(j.id), falta = restam(j.id);
      const texto = !aberto ? "Abrir por 1 rapadura" : falta ? `Descansando: ${api.duracao(falta)}` : "Jogar";
      if (situacao.textContent !== texto) situacao.textContent = texto;
      botao.disabled = aberto ? falta > 0 : estado.rapaduras < 1;
      botao.classList.toggle("fechado", !aberto);
    }
    $("jogosAviso").hidden = !!estado.rapaduraDesde;
  }
  return { iniciar, atualizar, abrir, prontos, novaMontaria, passoMontaria, puxar };
})();
