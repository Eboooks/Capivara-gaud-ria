"use strict";
// Tela inicial: Continuar (ou Jogar, na primeira vez), Novo jogo, Configurações e Como jogar.
// O jogo fica parado enquanto ela está aberta. Quem guarda e apaga o progresso é o game.js (api).
const Inicio = (() => {
  const $ = id => document.getElementById(id);
  const { h } = Janela;
  let api = null, aberto = false, focoAntes = null;

  const resumo = e => {
    const partes = [e.nome, `${api.fmt(Math.floor(e.saldo))} mates`];
    if (e.tropeadas) partes.push(`${e.tropeadas} ${e.tropeadas === 1 ? "tropeada" : "tropeadas"}`);
    return partes.join(" · ");
  };
  function vestirBicho() {
    const origem = $("capivara"), destino = $("inicioBicho");
    destino.replaceChildren(origem.querySelector("svg").cloneNode(true));
    destino.setAttribute("style", origem.getAttribute("style") || "");
  }
  function montar() {
    const e = api.estado(), tem = api.temProgresso();
    $("inicioResumo").hidden = !tem;
    $("inicioResumo").textContent = tem ? resumo(e) : "Cevar mate, tropear e acender estrelas no pampa.";
    $("btnJogar").hidden = tem;
    $("btnContinuar").hidden = !tem;
    $("btnNovo").hidden = !tem;
    vestirBicho();
  }
  function abrir(inicial = false) {
    if (aberto) return;
    if (inicial !== true) api.salvar();
    aberto = true;
    focoAntes = document.activeElement;
    Janela.segurar(true);
    montar();
    $("inicio").hidden = false;
    document.querySelector("main").inert = true;
    document.body.classList.add("noInicio");
    ($("btnContinuar").hidden ? $("btnJogar") : $("btnContinuar")).focus();
  }
  function fechar() {
    if (!aberto) return;
    aberto = false;
    $("inicio").hidden = true;
    document.querySelector("main").inert = false;
    document.body.classList.remove("noInicio");
    focoAntes?.focus?.();
    Janela.segurar(false);
    api.retomar();
  }

  // ---------- Configurações ----------
  const OPCOES = [
    ["som", "Som", () => api.estado().som ? "ligado" : "desligado"],
    ["gaita", "Música de gaita", () => api.estado().musica ? "ligada" : "desligada"],
    ["movimento", "Animações", () => api.estado().animacoes ? "ligadas" : "desligadas"],
    ["segurar", "Segurar para cevar", () => api.estado().segurar ? "ligado" : "desligado"],
    ["festa", "Natal", () => ({ auto: "automático", sim: "sempre", nao: "desligado" }[api.estado().festa])],
  ];
  function configuracoes() {
    const botoes = OPCOES.map(([id, nome, valor]) => {
      const b = h("button", { type: "button", class: "opcaoConfig", id: "cfg-" + id });
      const pintar = () => { b.textContent = `${nome}: ${valor()}`; };
      b.addEventListener("click", () => { $(id).click(); pintar(); });
      pintar();
      return b;
    });
    Janela.abrir({
      nome: "Configurações", fechar: "Voltar", agora: true,
      conteudo: [
        h("div", { class: "opcoes colunaUnica" }, ...botoes),
        h("p", { class: "nota" }, "O som e a música só tocam depois do primeiro toque na tela. O jogo salva sozinho neste navegador; para levar o progresso para outro aparelho, use Exportar na aba Mais."),
        h("button", { type: "button", class: "opcaoConfig", id: "cfg-tutorial", onclick: () => { Janela.fecharSo(); fechar(); api.reverTutorial(); } }, "Rever o tutorial"),
      ],
    });
  }

  // ---------- Novo jogo ----------
  function novoJogo() {
    Janela.abrir({
      nome: "Começar um jogo novo?", fechar: "Não, voltar", agora: true,
      conteudo: [
        h("p", {}, "Isto apaga o progresso salvo neste navegador: mates, construções, estrelas, conquistas e tudo mais."),
        h("p", { class: "nota" }, "Se quiser guardar o jogo atual, volte, abra Mais no jogo e use Exportar antes."),
        h("button", { type: "button", class: "acao perigo", id: "confirmarNovo", onclick: () => { Janela.fechar(); api.novoJogo(); fechar(); } }, "Sim, apagar e começar de novo"),
      ],
    });
  }

  function iniciar(a) {
    api = a;
    $("btnJogar").addEventListener("click", () => { fechar(); api.comecouTutorial(); });
    $("btnContinuar").addEventListener("click", fechar);
    $("btnNovo").addEventListener("click", novoJogo);
    $("btnConfig").addEventListener("click", configuracoes);
    $("btnComoJogar").addEventListener("click", () => { fechar(); api.reverTutorial(); });
    $("abrirMenu").addEventListener("click", () => abrir());
    $("abrirMenu2").addEventListener("click", () => abrir());
  }
  return { iniciar, abrir, fechar, resumir: () => aberto && montar(), get aberto() { return aberto; } };
})();
