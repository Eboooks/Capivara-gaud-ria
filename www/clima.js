"use strict";
// O tempo do pampa: muda sozinho a cada poucos minutos, é igual para todo mundo (sai do relógio, nada fica salvo)
// e dá um bônus pequeno. A conta está em rules.js (climaEm); aqui ficam o selo no campo e a janelinha.
const Clima = (() => {
  const $ = id => document.getElementById(id);
  const { h } = Janela;
  let api = null, atual = climaEm(), bonus = efClima(atual.clima), rotulo = "", icone = "";

  function trocar(agora, avisar) {
    atual = climaEm(agora);
    bonus = efClima(atual.clima);
    Paisagem.clima(atual.clima.id, !avisar);
    if (avisar && api) api.avisar(`${atual.clima.icone} ${atual.clima.nome}: ${atual.clima.texto}`);
  }
  const relogio = ms => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  function atualizar(agora = Date.now()) {
    if (agora >= atual.fim) trocar(agora, true);
    const c = atual.clima, botao = $("clima"), quanto = mmss(Math.max(0, (atual.fim - agora) / 1000));
    if (icone !== c.id) {
      icone = c.id;
      $("climaIcone").textContent = c.icone;
      botao.title = `${c.nome}: ${c.texto}`;
      botao.setAttribute("aria-label", `Tempo no pampa: ${c.nome}. ${c.texto}. Toque para ver a previsão.`);
    }
    if (rotulo !== quanto) { rotulo = quanto; $("climaTempo").textContent = quanto; }
  }
  function abrir() {
    const agora = Date.now(), c = atual.clima, dur = AJUSTES.climaSegundos * 1000, primeiro = atual.fim / dur;
    const linha = (clima, quando) => h("li", {}, h("i", { "aria-hidden": "true" }, clima.icone), h("span", {}, h("b", {}, clima.nome), clima.texto), h("em", {}, quando));
    Janela.abrir({
      nome: "Tempo no pampa",
      conteudo: [
        h("div", { class: "climaAtual" }, h("i", { "aria-hidden": "true" }, c.icone), h("b", {}, c.nome), h("p", {}, c.texto)),
        h("p", { class: "nota" }, `Estação: ${ESTACOES[atual.estacao]}. Muda daqui a ${mmss(Math.max(0, (atual.fim - agora) / 1000))}.`),
        h("h3", {}, "Previsão"),
        h("ul", { class: "previsao" }, ...[0, 1, 2].map(k => linha(climaDoPeriodo(primeiro + k), `às ${relogio(atual.fim + k * dur)}`))),
        h("p", { class: "nota" }, "O tempo segue o relógio e a estação do sul, e é igual em qualquer aparelho. Ele muda a cada 4 minutos e dura mesmo com o jogo fechado."),
      ],
    });
  }
  function iniciar(a) {
    api = a;
    Paisagem.clima(atual.clima.id, true);
    $("clima").addEventListener("click", abrir);
    atualizar();
  }
  return { iniciar, atualizar, ef: () => bonus, atual: () => atual };
})();
