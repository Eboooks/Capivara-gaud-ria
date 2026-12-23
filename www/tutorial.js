"use strict";
// Tutorial para quem está começando: um cartão que acompanha o que a pessoa faz.
// Passos de ação só avançam quando a pessoa faz a coisa; os outros têm botão "Próximo".
// O passo atual fica em estado.tutorial (-1 = feito ou pulado), então volta de onde parou.
const Tutorial = (() => {
  const $ = id => document.getElementById(id);
  const { h } = Janela;
  let api = null, cartao = null, destaque = null, passoMostrado = -2, inicioDoPasso = null, esperando = false;

  const PASSOS = [
    { titulo: "Buenas, tchê!", texto: "Esta é a capivara gaúcha. Ela ceva mate o dia inteiro, mas no começo precisa de ti. Vou mostrar o jeito em um minutinho. Dá pra pular quando quiser.", botao: "Bora" },
    { titulo: "Faz um carinho", alvo: "#capivara", aba: null, meta: 5, texto: "Toque na capivara (ou clique) cinco vezes. Cada toque ceva um mate. Com vários dedos, cada dedo conta.",
      mede: e => e.cliques, progresso: (n, meta) => `${Math.min(n, meta)} de ${meta}` },
    { titulo: "Teus mates", alvo: ".placa", texto: "Aqui em cima ficam teus mates, quantos tu produz por segundo e quanto vale cada clique.", botao: "Entendi" },
    { titulo: "A primeira Cuia amiga", alvo: "#comprar-cuia", aba: "loja", texto: e => `Mates compram ajudantes. A Cuia amiga ceva sozinha. Continua clicando até juntar 15 mates e compra uma na Loja. ${e.saldo >= 15 ? "Já dá! Toque nela." : `Faltam ${Math.max(0, Math.ceil(15 - e.saldo))}.`}`,
      feito: e => e.qtd.cuia >= 1 },
    { titulo: "Mates sem clicar", alvo: ".taxa", texto: "Viu? Agora o \"por segundo\" subiu: a cuia ceva sozinha. Quanto mais ajudantes, mais mate sem fazer força. Com mais mates, compre a Vó chimarreira e as outras construções da Loja.", botao: "Entendi" },
    { titulo: "Melhorias dobram tudo", alvo: "#melhorias", aba: "loja", texto: e => e.melhorias.length ? "Isso! Melhorias fazem o que tu já tem render mais." : "Quando juntar mates, aparecem cartões em Melhorias. Cada um deixa uma coisa render mais, em geral o dobro. Compre a primeira que couber (a mais barata aparece primeiro).",
      feito: e => e.melhorias.length >= 1 },
    { titulo: "A roda de mate", alvo: "#capivara", texto: "Clique rápido e a Roda de mate enche: o clique vale mais enquanto a roda estiver cheia. Às vezes sai uma cevada certeira, que vale vários cliques de uma vez.", botao: "Bacana" },
    { titulo: "Pinhão dourado", texto: "De vez em quando um pinhão dourado aparece no campo. Pegue rápido: dá mates ou uma produção bem maior por um tempinho. Chimangos que aparecerem também pedem um toque para sair.", botao: "Certo" },
    { titulo: "As abas", alvo: "nav[role=tablist]", texto: "Loja: construções e melhorias. Jogos: horta da vó e minijogos (abrem com o tempo). Tropeada: recomeçar com bônus eterno. Conquistas e Mais: opções e backup.", botao: "Entendi" },
    { titulo: "A tropeada", texto: "Quando passar de 1 milhão de mates, a aba Tropeada deixa recomeçar do zero com bônus para sempre e esporas para acender estrelas na Constelação do pampa. É o coração do jogo: o céu tem 78 estrelas.", botao: "Entendi" },
    { titulo: "Pronto, peão!", texto: "O jogo salva sozinho. Se quiser rever isto, abra o menu ☰ e vá em Configurações. Agora é cevar, tchê!", botao: "Começar a cevar", fim: true },
  ];

  function montar() {
    cartao = h("aside", { id: "tutorial", class: "tutorial", "aria-live": "polite", hidden: true },
      h("small", { id: "tutPasso" }),
      h("h3", { id: "tutTitulo" }),
      h("p", { id: "tutTexto" }),
      h("p", { id: "tutProg", class: "tutProg", hidden: true }),
      h("div", { class: "tutBotoes" },
        h("button", { type: "button", id: "tutPular", class: "tutPular" }, "Pular tutorial"),
        h("button", { type: "button", id: "tutProximo", class: "tutProximo" }, "Próximo")));
    document.body.append(cartao);
    $("tutPular").addEventListener("click", pular);
    $("tutProximo").addEventListener("click", avancar);
  }
  const passo = () => PASSOS[api.estado().tutorial];
  const ativo = () => api.estado().tutorial >= 0 && api.estado().tutorial < PASSOS.length;

  function destacar(seletor) {
    destaque?.classList.remove("destaqueTutorial");
    destaque = seletor ? document.querySelector(seletor) : null;
    destaque?.classList.add("destaqueTutorial");
  }
  function mostrarAba(aba) {
    if (!aba) return;
    const b = document.querySelector(`[data-aba="${aba}"]`);
    if (b && b.getAttribute("aria-selected") !== "true") b.click();
  }
  function avancar() {
    const e = api.estado(), p = passo();
    if (!p) return;
    if (p.fim) { terminar(); return; }
    e.tutorial++;
    passoMostrado = -2;
    api.salvar();
    atualizar();
  }
  function terminar() {
    api.estado().tutorial = -1;
    destacar(null);
    cartao.hidden = true;
    passoMostrado = -2;
    api.salvar();
  }
  function pular() { terminar(); api.avisar("Tutorial pulado. Dá pra rever em Configurações."); }

  // Chamado a cada volta do jogo: mostra o passo, confere se foi cumprido e mantém o texto em dia
  function atualizar() {
    if (!cartao) return;
    const e = api.estado();
    if (!ativo() || Inicio.aberto) { cartao.hidden = true; if (!ativo()) destacar(null); return; }
    let p = passo();
    // passo de ação que já está cumprido (quem revê o tutorial): segue em frente
    if (e.tutorial !== passoMostrado && p.feito && p.feito(e)) { e.tutorial++; atualizar(); return; }
    if (e.tutorial !== passoMostrado) {
      passoMostrado = e.tutorial;
      inicioDoPasso = p.mede ? p.mede(e) : null;
      mostrarAba(p.aba);
      destacar(p.alvo);
      $("tutPasso").textContent = `Tutorial ${e.tutorial + 1} de ${PASSOS.length}`;
      $("tutTitulo").textContent = p.titulo;
      // passo de ação também tem o botão, para quem quiser pular só aquele passo
      $("tutProximo").textContent = p.botao || "Pular este passo";
      $("tutProximo").classList.toggle("secundario", !p.botao);
      const alvo = p.alvo && document.querySelector(p.alvo);
      if (alvo) {
        const r = alvo.getBoundingClientRect();
        if (r.top < 0 || r.bottom > innerHeight * 0.7) alvo.scrollIntoView({ block: p.aba ? "center" : "start", behavior: "smooth" });
      }
    }
    const texto = typeof p.texto === "function" ? p.texto(e) : p.texto;
    if ($("tutTexto").textContent !== texto) $("tutTexto").textContent = texto;
    // passos de ação
    let prog = "";
    if (p.meta) {
      const feitos = p.mede(e) - inicioDoPasso;
      prog = p.progresso(feitos, p.meta);
      if (feitos >= p.meta) { avancar(); return; }
    }
    if (p.feito && p.feito(e) && !esperando) { // dá um tempinho para a pessoa ver o resultado
      esperando = true;
      const daVez = e.tutorial;
      setTimeout(() => { esperando = false; if (api.estado().tutorial === daVez) avancar(); }, 700);
    }
    $("tutProg").hidden = !prog;
    if (prog && $("tutProg").textContent !== prog) $("tutProg").textContent = prog;
    cartao.hidden = false;
  }
  function recomecar() { api.estado().tutorial = 0; passoMostrado = -2; esperando = false; atualizar(); }

  return {
    iniciar(a) { api = a; montar(); },
    atualizar, recomecar, pular,
    get ativo() { return !!api && ativo() && !Inicio.aberto; },
  };
})();
