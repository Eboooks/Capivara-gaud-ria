"use strict";
// Guarda-roupa: veste a capivara e mostra o que ainda falta liberar.
const Roupas = (() => {
  const $ = id => document.getElementById(id);
  const { h } = Janela;
  let api, vestida = "";
  const TITULOS = { chapeu: "Chapéus", lenco: "Lenços", bombacha: "Bombachas" };

  const chapeuVisivel = estado => (estado.roupa.chapeu === "padrao" ? (ehNatal(estado) ? "gorro" : "aba") : estado.roupa.chapeu);
  function vestir() {
    const estado = api.estado(), chapeu = chapeuVisivel(estado), chave = chapeu + estado.roupa.lenco + estado.roupa.bombacha;
    if (chave === vestida) return;
    vestida = chave;
    const bicho = $("capivara");
    for (const g of bicho.querySelectorAll("[data-chapeu]")) g.toggleAttribute("hidden", g.dataset.chapeu !== chapeu);
    const lenco = ROUPAS.lenco.find(x => x.id === estado.roupa.lenco), bombacha = ROUPAS.bombacha.find(x => x.id === estado.roupa.bombacha);
    bicho.style.setProperty("--lenco-cor", lenco.cor);
    bicho.style.setProperty("--lenco-no", lenco.no);
    bicho.style.setProperty("--bombacha", bombacha.cor);
  }
  // Uma peça liberada continua liberada mesmo depois de uma tropeada
  const liberada = (estado, tipo, item) => item.ok(estado) || estado.roupa[tipo] === item.id || estado.guardadas.includes(`${tipo}:${item.id}`);
  function conferir() {
    const estado = api.estado();
    for (const [tipo, itens] of Object.entries(ROUPAS)) {
      for (const item of itens) {
        const chave = `${tipo}:${item.id}`;
        if (item.como.startsWith("De fábrica") || estado.guardadas.includes(chave) || !item.ok(estado)) continue;
        estado.guardadas.push(chave);
        api.avisar(`Peça nova no guarda-roupa: ${item.nome}`, "conquista");
      }
    }
  }
  function amostra(tipo, item) {
    const s = h("i", { class: "amostra", "aria-hidden": "true" });
    if (item.cor) s.style.background = item.cor;
    else s.textContent = { padrao: "🤠", nenhum: "🚫", boina: "🧢", palha: "👒", gorro: "🎅", coroa: "👑", couro: "🧑‍🌾", quepe: "🎖️", estrelado: "🪄" }[item.id] || "";
    return s;
  }
  function conteudo() {
    const estado = api.estado();
    return Object.entries(ROUPAS).flatMap(([tipo, itens]) => [
      h("h3", {}, TITULOS[tipo]),
      h("div", { class: "pecas" }, ...itens.map(item => {
        const tem = liberada(estado, tipo, item), usando = estado.roupa[tipo] === item.id;
        return h("button", { type: "button", class: "peca", id: `peca-${tipo}-${item.id}`, "aria-pressed": usando, disabled: !tem, onclick: e => {
          api.estado().roupa[tipo] = item.id;
          for (const b of e.currentTarget.parentNode.children) b.setAttribute("aria-pressed", String(b === e.currentTarget));
          vestir(); api.salvar();
          Som.toca("compra");
        } }, amostra(tipo, item), h("b", {}, item.nome), h("span", {}, tem ? "" : item.como));
      })),
    ]);
  }
  function iniciar(a) {
    api = a;
    $("abrirRoupas").addEventListener("click", () => { conferir(); Janela.abrir({ nome: "Guarda-roupa", conteudo: conteudo() }); });
  }
  return { iniciar, vestir, conferir };
})();
