"use strict";
// Presente do dia: um mimo por dia, melhor a cada dia seguido. Perdeu um dia, a sequência volta ao começo.
const Diario = (() => {
  const $ = id => document.getElementById(id);
  const { h } = Janela;
  let api = null, marca = "";
  const MINIMO = 50; // só aparece depois do primeiro punhado de mates, para não atrapalhar o começo

  const dia = () => diaTexto();
  const visivel = e => e.totalSempre >= MINIMO;
  function atualizar() {
    const e = api.estado(), botao = $("presenteDia"), tem = visivel(e) && presenteDisponivel(e, dia());
    const chave = `${visivel(e)}|${tem}`;
    if (chave === marca) return;
    marca = chave;
    botao.hidden = !visivel(e);
    botao.classList.toggle("novo", tem);
    botao.setAttribute("aria-label", tem ? "Pegar o presente do dia" : "Ver a sequência de presentes");
    botao.title = tem ? "Presente do dia!" : "Presente do dia";
  }
  // Os sete dias da semana de sequência, com o prêmio de cada um
  function calendario(e, seqHoje, pegouHoje) {
    const pos = ((seqHoje - 1) % 7) + 1;
    return h("ol", { class: "semana" }, ...[1, 2, 3, 4, 5, 6, 7].map(k => {
      const feito = k < pos || (k === pos && pegouHoje), hoje = k === pos && !pegouHoje;
      const premio = premioDoDia(e, seqHoje - pos + k);
      return h("li", { class: feito ? "feito" : hoje ? "hoje" : "" },
        h("small", {}, `Dia ${k}`), h("i", { "aria-hidden": "true" }, feito ? "✔" : k === 7 ? "🧉" : "🎁"),
        h("b", {}, fmt(premio.mates)), k === 7 ? h("small", {}, "+ mateada") : null);
    }));
  }
  function abrir() {
    const e = api.estado(), hoje = dia();
    const havia = e.sequencia, novo = presenteDisponivel(e, hoje);
    const r = novo ? pegarPresente(e, hoje) : null;
    if (r) {
      api.ganhar(r.mates);
      if (r.mateada && producaoBase(e) > 0) api.ligarEfeito("cps", 7, 77, "Presente do dia: produção 7x");
      Som.toca("brilho"); api.faiscas($("presenteDia"), 18); api.salvar(); api.atualizar();
    }
    marca = ""; atualizar();
    const seq = e.sequencia, perdeu = r && havia > 1 && r.seq === 1;
    Janela.abrir({
      nome: r ? "Presente do dia!" : "Presente do dia",
      conteudo: [
        r ? h("p", { class: "premio grande" }, `+${fmt(r.mates)} mates`) : h("p", {}, "Já pegou o de hoje. Volte amanhã para a sequência crescer."),
        h("p", {}, `Sequência: ${seq} ${seq === 1 ? "dia seguido" : "dias seguidos"}. Melhor: ${e.melhorSequencia}.`),
        perdeu ? h("p", { class: "nota" }, "Faltou um dia, então a sequência recomeçou. Sem estresse, é só tomar o mate de novo.") : null,
        calendario(e, seq, true),
        h("p", { class: "nota" }, r && r.mateada ? "Dia sete: mateada de produção 7x por um tempo." : "O prêmio cresce a cada dia seguido e acompanha a tua produção. No sétimo dia vem uma mateada."),
      ],
    });
  }
  function iniciar(a) {
    api = a;
    $("presenteDia").addEventListener("click", abrir);
    atualizar();
  }
  return { iniciar, atualizar };
})();
