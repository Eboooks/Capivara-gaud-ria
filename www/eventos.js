"use strict";
// Surpresas que aparecem no campo: Boitatá, presentes de Natal e causos com escolha.
const Eventos = (() => {
  const $ = id => document.getElementById(id);
  const { h } = Janela;
  let api, proximoBoitata = 0, proximoPresente = 0, proximoCauso = 0, somePresente = 0, someBoitata = 0, someCauso = 0, historiaAtual = -1;
  const entre = (a, b) => (a + Math.random() * (b - a)) * 1000;

  // ---------- Boitatá ----------
  function soltarBoitata() {
    const b = $("boitata");
    b.style.top = 22 + Math.random() * 46 + "%";
    b.classList.toggle("volta", Math.random() < 0.5);
    b.hidden = false;
    someBoitata = Date.now() + 14000;
    Som.toca("fogo");
  }
  function pegarBoitata(sorteio = Math.random()) {
    const estado = api.estado(), b = $("boitata");
    if (b.hidden) return;
    api.faiscas(b, 28, "#ff9b2b");
    b.hidden = true;
    estado.boitatas++;
    if (sorteio < 0.6) {
      const premio = mates(estado, 900);
      api.ganhar(premio);
      api.avisar(`O Boitatá deixou ${api.fmt(premio)} mates no rastro!`, "ouro");
    } else api.ligarEfeito("cps", 3, 60, "Fogo do Boitatá: produção 3x");
    api.atualizar(); api.salvar();
  }

  // ---------- Presentes de Natal ----------
  function soltarPresente() {
    const b = $("presente");
    b.style.left = 8 + Math.random() * 76 + "%";
    b.classList.remove("cai"); b.hidden = false; void b.offsetWidth; b.classList.add("cai");
    somePresente = Date.now() + 16000;
  }
  function pegarPresente(sorteio = Math.random()) {
    const estado = api.estado(), b = $("presente");
    if (b.hidden) return;
    api.faiscas(b, 22, "#ff6b6b");
    b.hidden = true;
    estado.presentes++;
    Som.toca("presente");
    if (sorteio < 0.55) {
      const premio = mates(estado, 420);
      api.ganhar(premio);
      api.avisar(`Presente aberto: +${api.fmt(premio)} mates!`, "ouro");
    } else if (sorteio < 0.75) api.ligarEfeito("cps", 2, 60, "Espírito de Natal: produção 2x");
    else if (sorteio < 0.92) api.ligarEfeito("clique", 7, 45, "Meia cheia: clique 7x");
    else if (estado.rapaduraDesde) { estado.rapaduras++; api.avisar("O presente era uma rapadura!", "ouro"); }
    else api.ligarEfeito("cps", 3, 45, "Panetone campeiro: produção 3x");
    api.atualizar(); api.salvar();
  }

  // ---------- Causos com escolha ----------
  function chamarCauso() {
    let i = Math.floor(Math.random() * HISTORIAS.length);
    if (i === historiaAtual) i = (i + 1) % HISTORIAS.length;
    historiaAtual = i;
    $("balao").hidden = false;
    someCauso = Date.now() + 45000;
    Som.toca("brilho");
  }
  function aplicarPremio(premio) {
    const estado = api.estado(), partes = [];
    if (premio.seg) { const n = mates(estado, premio.seg); api.ganhar(n); partes.push(`+${api.fmt(n)} mates`); }
    if (premio.perde) { const n = Math.floor(estado.saldo * premio.perde); estado.saldo -= n; partes.push(`−${api.fmt(n)} mates`); }
    if (premio.rapadura) {
      if (estado.rapaduraDesde) { estado.rapaduras += premio.rapadura; partes.push("+1 rapadura"); }
      else { const n = mates(estado, 600); api.ganhar(n); partes.push(`+${api.fmt(n)} mates`); }
    }
    if (premio.prod) { api.ligarEfeito("cps", premio.prod[0], premio.prod[1], `Causo bom: produção ${String(premio.prod[0]).replace(".", ",")}x`); partes.push(`produção ${String(premio.prod[0]).replace(".", ",")}x`); }
    if (premio.clique) { api.ligarEfeito("clique", premio.clique[0], premio.clique[1], `Causo bom: clique ${premio.clique[0]}x`); partes.push(`clique ${premio.clique[0]}x`); }
    return partes.join(", ");
  }
  function escolher(opcao, sorteio = Math.random()) {
    let soma = 0;
    const fim = opcao.fins.find(([chance]) => sorteio < (soma += chance)) || opcao.fins[opcao.fins.length - 1];
    const [, texto, premio] = fim, ganho = aplicarPremio(premio);
    api.estado().causosVistos++;
    api.atualizar(); api.salvar();
    return { texto, ganho };
  }
  function abrirCauso() {
    if (historiaAtual < 0) return;
    const historia = HISTORIAS[historiaAtual];
    $("balao").hidden = true;
    const resposta = h("div", { "aria-live": "polite" });
    const botoes = historia.opcoes.map(op => h("button", { type: "button", class: "escolha", onclick: () => {
      botoes.forEach(b => (b.disabled = true));
      const { texto, ganho } = escolher(op);
      resposta.replaceChildren(h("p", { class: "desfecho" }, texto), ganho ? h("p", { class: "premio" }, ganho) : null);
    } }, op.rotulo));
    Janela.abrir({ nome: "Um causo", conteudo: [h("p", {}, historia.texto), h("div", { class: "escolhas" }, ...botoes), resposta] });
  }

  function agendar(agora = Date.now()) {
    proximoBoitata = agora + entre(AJUSTES.boitataMin, AJUSTES.boitataMax);
    proximoPresente = agora + entre(15, AJUSTES.presenteMin);
    proximoCauso = agora + entre(AJUSTES.causoMin, AJUSTES.causoMax);
  }
  // chamado a cada volta do laço principal
  function cuidar(agora, livre) {
    const estado = api.estado(), boi = $("boitata"), pres = $("presente"), balao = $("balao");
    if (!boi.hidden && agora >= someBoitata) boi.hidden = true;
    if (!pres.hidden && agora >= somePresente) pres.hidden = true;
    if (!balao.hidden && agora >= someCauso) balao.hidden = true;
    if (!livre) return;
    if (boi.hidden && agora >= proximoBoitata) {
      // só aparece de noite; com as animações paradas o céu não anda, então vale qualquer hora
      if (estado.totalSempre >= 1000 && (Paisagem.escuro() > 0.3 || !estado.animacoes)) {
        soltarBoitata();
        proximoBoitata = agora + entre(AJUSTES.boitataMin, AJUSTES.boitataMax);
      } else proximoBoitata = agora + 4000;
    }
    if (pres.hidden && agora >= proximoPresente) {
      if (ehNatal(estado)) soltarPresente();
      proximoPresente = agora + entre(AJUSTES.presenteMin, AJUSTES.presenteMax);
    }
    if (balao.hidden && agora >= proximoCauso) {
      if (estado.totalSempre >= 500) chamarCauso();
      proximoCauso = agora + entre(AJUSTES.causoMin, AJUSTES.causoMax);
    }
  }
  function limpar() {
    for (const id of ["boitata", "presente", "balao"]) $(id).hidden = true;
    agendar();
  }
  function iniciar(a) {
    api = a;
    api.aoTocar($("boitata"), () => pegarBoitata());
    api.aoTocar($("presente"), () => pegarPresente());
    $("balao").addEventListener("click", abrirCauso);
    agendar();
  }
  return { iniciar, cuidar, limpar, soltarBoitata, pegarBoitata, soltarPresente, pegarPresente, chamarCauso, escolher };
})();
