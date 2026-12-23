"use strict";
// A janelinha usada pelos minijogos, causos, guarda-roupa e resumo de volta.
const Janela = (() => {
  const caixa = document.getElementById("janela"), titulo = document.getElementById("janelaTitulo"),
    corpo = document.getElementById("janelaCorpo"), botao = document.getElementById("janelaFechar");
  let aoFechar = null, fila = [], segurada = false;

  // cria um elemento: h("p", {class: "nota"}, "texto", outroElemento)
  function h(tag, atributos = {}, ...filhos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(atributos)) {
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (v !== false) el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...filhos.filter(f => f !== null && f !== undefined && f !== false));
    return el;
  }
  function abrir({ nome, conteudo, fechar = "Voltar pro campo", aoSair = null, agora = false }) {
    if (caixa.open || (segurada && !agora)) { fila.push({ nome, conteudo, fechar, aoSair }); return; }
    titulo.textContent = nome;
    corpo.replaceChildren(...conteudo.filter(Boolean));
    botao.textContent = fechar;
    aoFechar = aoSair;
    caixa.showModal();
    caixa.scrollTop = 0;
  }
  function limpar() {
    const fim = aoFechar;
    aoFechar = null;
    corpo.replaceChildren();
    if (fim) fim();
    if (fila.length) abrir(fila.shift());
  }
  const fecharAgora = () => { if (caixa.open) caixa.close(); };
  botao.addEventListener("click", fecharAgora);
  caixa.addEventListener("close", limpar);
  // Segura as janelas novas enquanto outra tela (a inicial) está aberta; ao soltar, elas aparecem em fila
  function segurar(sim) { segurada = sim; if (!sim && !caixa.open && fila.length) abrir(fila.shift()); }
  return { abrir, h, segurar, fecharSo: fecharAgora, fechar: () => { fila = []; fecharAgora(); }, get aberta() { return caixa.open; } };
})();
