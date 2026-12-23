"use strict";
// Horta da Vó: nove canteiros na aba Jogos. Planta de graça, rega para apressar, colhe quando amadurece.
// Nada apodrece, então dá para largar o jogo e voltar. As contas (rendimento, Três Irmãs) estão em rules.js.
const Horta = (() => {
  const $ = id => document.getElementById(id);
  const { h } = Janela;
  let api = null, semente = "erva", arrancando = false, montada = false;
  let canteiros = [], sementes = new Map();

  // ---------- Desenho: cada planta tem 4 fases, a última é a madura ----------
  const ESCALA = [0.42, 0.65, 0.88, 1];
  const FOLHA = (x, y, rx, ry, giro, cor = "#4c9446") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${giro} ${x} ${y})" fill="${cor}" stroke="#235c24" stroke-width="1"/>`;
  const CORPO = {
    erva: m => `<path d="M30 52V28" stroke="#6b4a2a" stroke-width="3" stroke-linecap="round"/>`
      + [[20, 40, -30], [40, 40, 30], [21, 30, -40], [39, 30, 40]].map(([x, y, g]) => FOLHA(x, y, 9, 4.5, g, m ? "#5db04a" : "#3f8f3a")).join("")
      + FOLHA(30, 20, 4.5, 9, 0, m ? "#5db04a" : "#3f8f3a")
      + (m ? `<g fill="#fff"><circle cx="24" cy="22" r="2"/><circle cx="36" cy="24" r="2"/><circle cx="30" cy="12" r="2"/></g>` : ""),
    milho: m => `<path d="M30 52V8" stroke="#5f9c46" stroke-width="4" stroke-linecap="round"/>`
      + `<path d="M30 44C18 42 12 34 8 28C20 30 28 36 30 40Z" fill="#4c9446"/><path d="M30 34C42 32 48 24 52 18C40 20 32 26 30 30Z" fill="#4c9446"/><path d="M30 24C20 22 15 16 12 10C22 12 28 17 30 20Z" fill="#5db04a"/>`
      + (m ? `<path d="M30 8l-4-5M30 8v-6M30 8l4-5" stroke="#d9b24a" stroke-width="1.6" stroke-linecap="round"/><path d="M31 32c7-2 10 3 9 11-1 7-7 9-10 6z" fill="#f2c230" stroke="#b8860b" stroke-width="1.2"/><path d="M30 50c-7-4-7-15 0-18" fill="none" stroke="#3f8f3a" stroke-width="3" stroke-linecap="round"/>` : ""),
    feijao: m => `<path d="M30 52V6" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/><path d="M30 50C18 44 42 38 30 32C18 26 42 20 30 14" fill="none" stroke="#5f9c46" stroke-width="2.6"/>`
      + [[20, 44, -20], [40, 36, 20], [20, 28, -20], [40, 20, 20]].map(([x, y, g]) => FOLHA(x, y, 6.5, 4.5, g)).join("")
      + (m ? `<path d="M36 30c7 4 8 12 6 20M23 34c-6 3-7 10-5 17" fill="none" stroke="#2f7d46" stroke-width="3.6" stroke-linecap="round"/>` : ""),
    abobora: m => `<path d="M30 50C14 50 8 38 12 30C20 34 28 40 30 48z" fill="#4c9446" stroke="#235c24"/><path d="M30 50C46 50 52 38 48 30C40 34 32 40 30 48z" fill="#4c9446" stroke="#235c24"/><path d="M44 34c6-6 10-2 8 3" fill="none" stroke="#5f9c46" stroke-width="2"/>`
      + (m ? `<ellipse cx="30" cy="40" rx="15" ry="11" fill="#e8892b" stroke="#a65a12" stroke-width="1.6"/><path d="M30 29c-5 4-5 18 0 22M30 29c5 4 5 18 0 22M22 31c-3 6-3 14 1 19M38 31c3 6 3 14-1 19" fill="none" stroke="#a65a12" stroke-width="1.4"/><path d="M30 29l2-7" stroke="#4c7a2a" stroke-width="3.2" stroke-linecap="round"/>`
        : `<ellipse cx="30" cy="46" rx="7" ry="5" fill="#7ab25a" stroke="#235c24"/>`),
    aipim: m => `<path d="M30 52V26M30 44L21 32M30 44L39 32" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round" fill="none"/>`
      + [-60, -30, 0, 30, 60].map(g => `<ellipse cx="30" cy="14" rx="2.8" ry="9" transform="rotate(${g} 30 25)" fill="#4c9446" stroke="#235c24" stroke-width=".8"/>`).join("")
      + [-40, 0, 40].map(g => `<ellipse cx="30" cy="22" rx="2.3" ry="6.5" transform="rotate(${g} 30 31)" fill="#5db04a"/>`).join("")
      + (m ? `<path d="M14 53c4-3 11-1 14 2-5 3-11 3-14-2zM34 54c4-3 11-2 13 1-4 3-10 3-13-1z" fill="#c08a52" stroke="#6b4423" stroke-width="1.2"/>` : ""),
    batata: m => `<path d="M30 52V30" stroke="#6b4a2a" stroke-width="3" stroke-linecap="round"/>`
      + [[18, 38, -40], [42, 38, 40], [20, 26, -50], [40, 26, 50], [30, 18, 0]].map(([x, y, g]) => `<path d="M${x} ${y}c-8-1-10-9-3-12 6 2 8 8 3 12z" transform="rotate(${g} ${x} ${y})" fill="${m ? "#7fbf5a" : "#4c9446"}" stroke="#235c24" stroke-width="1"/>`).join("")
      + (m ? `<path d="M9 54c3-5 14-4 16 1-4 4-13 4-16-1zM33 55c3-5 15-5 18 0-4 4-14 4-18 0zM22 49c3-4 12-3 13 1-3 3-10 3-13-1z" fill="#b5527a" stroke="#6b2a45" stroke-width="1.3"/>` : ""),
    moranga: m => `<path d="M30 50C16 50 9 40 13 33C21 36 28 42 30 48z" fill="#4c9446" stroke="#235c24"/><path d="M30 50C44 50 51 40 47 33C39 36 32 42 30 48z" fill="#4c9446" stroke="#235c24"/>`
      + (m ? `<ellipse cx="30" cy="38" rx="19" ry="13" fill="#7fa88e" stroke="#4a6e58" stroke-width="1.6"/><path d="M30 25c-7 4-8 22 0 26M30 25c7 4 8 22 0 26M19 28c-5 6-4 18 2 22M41 28c5 6 4 18-2 22" fill="none" stroke="#4a6e58" stroke-width="1.4"/><path d="M30 25v-5" stroke="#6b4a2a" stroke-width="3" stroke-linecap="round"/>`
        : `<ellipse cx="30" cy="46" rx="8" ry="5.5" fill="#9cc7a8" stroke="#4a6e58"/>`),
    uva: m => `<path d="M30 52V14M10 14h40" stroke="#6b4a2a" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M30 40c-14 0-16-14-4-16M30 30c14 0 16-14 4-16" fill="none" stroke="#5f9c46" stroke-width="2.4"/>`
      + FOLHA(19, 32, 8, 5.5, -30) + FOLHA(41, 22, 8, 5.5, 30) + FOLHA(22, 46, 7, 4.5, -20)
      + (m ? [[18, 20], [26, 22], [34, 20], [22, 28], [30, 28], [26, 35]].map(([x, y]) => `<circle cx="${x + 6}" cy="${y + 10}" r="4.3" fill="#6a3a8c" stroke="#3d1f56" stroke-width="1"/>`).join("") : ""),
    laranja: m => `<path d="M30 52V28" stroke="#5b3a21" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="20" r="17" fill="#3f8f3a" stroke="#235c24"/><circle cx="20" cy="26" r="10" fill="#4c9446"/><circle cx="41" cy="25" r="10" fill="#4c9446"/>`
      + (m ? [[22, 16], [38, 18], [30, 27], [20, 30], [41, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#f08a1c" stroke="#a65a12" stroke-width="1"/>`).join("") : `<circle cx="30" cy="20" r="2.5" fill="#fff"/>`),
    pinheiro: m => `<path d="M30 52V20" stroke="#5b3a21" stroke-width="4" stroke-linecap="round"/><path d="M8 20c8-9 36-9 44 0-8 5-36 5-44 0z" fill="#2f6b3a" stroke="#1b4524"/><path d="M14 31c6-5 26-5 32 0-6 4-26 4-32 0z" fill="#3a7d44" stroke="#1b4524"/>`
      + (m ? `<ellipse cx="43" cy="42" rx="5.5" ry="7" fill="#8a5a2b" stroke="#4a2c1a" stroke-width="1.2"/><path d="M20 40c3 0 6 3 5 7-4 1-7-3-5-7z" fill="#ffcf2b" stroke="#8a5a00" stroke-width="1.2"/>` : ""),
    flor: m => `<path d="M30 52V28" stroke="#4c9446" stroke-width="3" stroke-linecap="round"/>` + FOLHA(21, 42, 8, 3.4, -25) + FOLHA(39, 38, 8, 3.4, 25)
      + (m ? `<circle cx="30" cy="22" r="22" fill="#ffe36b" opacity=".35"/>` : "")
      + [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<ellipse cx="30" cy="12" rx="4" ry="8" transform="rotate(${i * 45} 30 22)" fill="#ffd23a" stroke="#c28a00" stroke-width=".8"/>`).join("")
      + `<circle cx="30" cy="22" r="6" fill="#a05a1a" stroke="#6b3a10"/>`,
  };
  // fase 0 a 3 (3 é a madura); o mesmo SVG serve de ícone da semente
  function arte(id, fase) {
    const s = ESCALA[fase];
    return `<svg viewBox="0 0 60 60" aria-hidden="true"><ellipse cx="30" cy="54" rx="21" ry="5" fill="rgb(0 0 0 / .22)"/><g transform="translate(30 52) scale(${s}) translate(-30 -52)">${CORPO[id](fase === 3)}</g></svg>`;
  }
  const fase = (c, agora) => { const p = progressoPlanta(c, agora); return p >= 1 ? 3 : p < 0.3 ? 0 : p < 0.6 ? 1 : 2; };
  const tempo = s => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : `${Math.ceil(s)} s`);
  const bonusDe = (e, i) => { const n = irmasPerto(e.horta, i); return n === 2 ? "×2,5" : n === 1 ? "×1,3" : ""; };
  const escrever = (el, v) => { if (el.textContent !== v) el.textContent = v; };

  // ---------- Ações ----------
  function colheu(r, varias) {
    if (!r.length) return;
    const total = r.reduce((t, x) => t + x.mates, 0), e = api.estado();
    api.ganhar(total);
    if (r.some(x => x.pinhao)) api.pinhaoJa();
    if (r.some(x => x.flor) && producaoBase(e) > 0) api.ligarEfeito("cps", 7, 60, "Flor-de-ouro: produção 7x");
    const trio = r.filter(x => x.trio).length;
    const nome = varias ? `${r.length} canteiros` : r[0].planta.nome;
    api.avisar(`${nome}: +${fmt(total)} mates${trio >= 3 ? ". Três Irmãs juntas!" : ""}`, trio >= 3 ? "ouro" : "");
    if (r.some(x => x.nasceuFlor)) api.avisar("Nasceu uma flor-de-ouro!", "ouro");
    for (const x of r) api.faiscas(canteiros[x.indice].el, x.flor || x.nasceuFlor ? 16 : 7, x.flor || x.nasceuFlor ? "#ffd23a" : "#9fdd55");
    Som.toca(r.some(x => x.flor || x.nasceuFlor) ? "brilho" : "acerto");
    api.salvar(); api.atualizar();
  }
  function tocar(i) {
    const e = api.estado(), c = e.horta.canteiros[i], agora = Date.now();
    if (arrancando) {
      if (arrancar(e, i)) { Som.toca("erro"); api.salvar(); }
    } else if (!c) {
      if (plantar(e, i, semente, agora)) { Som.toca("compra"); api.salvar(); }
    } else if (plantaPronta(c, agora)) colheuUm(i);
    else if (regar(e, i, agora)) { Som.toca("clique", 0); api.salvar(); }
    else api.avisar("Esse canteiro já foi regado.");
    api.atualizar();
  }
  function colheuUm(i) { const r = colher(api.estado(), i); if (r) colheu([r], false); }

  // ---------- Montagem ----------
  function montar() {
    montada = true;
    const raiz = $("horta");
    sementes = new Map(PLANTAS.filter(p => !p.flor).map(p => {
      const el = h("button", { type: "button", class: "semente", "aria-pressed": "false", onclick: () => { semente = p.id; arrancando = false; api.atualizar(); } },
        h("span", { class: "arte" }), h("b", {}, p.nome), h("small", {}));
      el.firstChild.innerHTML = arte(p.id, 3);
      return [p.id, el];
    }));
    canteiros = Array.from({ length: 9 }, (_, i) => {
      const el = h("button", { type: "button", class: "canteiro", onclick: () => tocar(i) },
        h("span", { class: "arte" }), h("i", { class: "agua", "aria-hidden": "true" }, "💧"), h("em", { class: "bonus" }), h("small", { class: "tempo" }), h("span", { class: "barra" }, h("i")));
      return { el, arte: el.querySelector(".arte"), tempo: el.querySelector(".tempo"), barra: el.querySelector(".barra i"), bonus: el.querySelector(".bonus"), chave: "" };
    });
    const colherBotao = h("button", { type: "button", class: "acao", id: "hortaColher", onclick: () => {
      colheu(colherTudo(api.estado()), true);
      api.atualizar();
    } }, "Colher tudo");
    const arrancarBotao = h("button", { type: "button", class: "acao", id: "hortaArrancar", "aria-pressed": "false", onclick: () => { arrancando = !arrancando; api.atualizar(); } }, "Arrancar: desligado");
    raiz.replaceChildren(
      h("p", { class: "nota", id: "hortaNota" }),
      h("div", { class: "sementes", id: "hortaSementes" }, ...sementes.values()),
      h("div", { class: "canteiros", id: "hortaGrade" }, ...canteiros.map(c => c.el)),
      h("div", { class: "opcoes" }, colherBotao, arrancarBotao),
      h("p", { class: "nota" }, "Toque num canteiro vazio para plantar a semente escolhida, e numa planta crescendo para regar (amadurece 25% mais depressa). Milho, feijão e abóbora lado a lado rendem mais: colha as três juntas, de preferência com Colher tudo. O que está maduro espera por ti, nada apodrece."),
    );
  }

  // ---------- A cada quadro ----------
  function prontas() { const e = api.estado(); return hortaProntas(e, Date.now()); }
  function atualizar(aba) {
    const e = api.estado(), agora = Date.now();
    if (!e.horta.aberta && e.totalSempre >= AJUSTES.hortaLibera) {
      e.horta.aberta = true;
      api.avisar("A vó abriu a horta! Olha na aba Jogos.", "ouro");
      api.salvar();
    }
    if (!montada) montar();
    if (aba !== "jogos") return;
    const raiz = $("horta");
    raiz.classList.toggle("fechada", !e.horta.aberta);
    escrever($("hortaNota"), e.horta.aberta
      ? `Colheitas: ${e.horta.colheitas}${e.horta.flores ? ` · flores-de-ouro: ${e.horta.flores}` : ""}`
      : `A vó abre a horta quando tu tiver cevado ${fmt(AJUSTES.hortaLibera)} mates no total (faltam ${fmt(Math.max(0, AJUSTES.hortaLibera - e.totalSempre))}).`);
    if (!plantaLiberada(e, planta(semente))) semente = "erva";
    for (const [id, el] of sementes) {
      const p = planta(id), livre = plantaLiberada(e, p);
      el.disabled = !livre || !e.horta.aberta;
      el.setAttribute("aria-pressed", String(id === semente && !arrancando));
      escrever(el.querySelector("small"), livre ? `${p.min} min` : `com ${fmt(p.libera)} mates`);
    }
    const pa = prontas(), botao = $("hortaColher"), arr = $("hortaArrancar");
    botao.disabled = !pa; escrever(botao, pa ? `Colher tudo (${pa})` : "Colher tudo");
    arr.setAttribute("aria-pressed", String(arrancando)); escrever(arr, "Arrancar: " + (arrancando ? "ligado" : "desligado"));
    arr.disabled = !e.horta.aberta;
    canteiros.forEach((k, i) => {
      const c = e.horta.canteiros[i], p = c && planta(c.id);
      k.el.disabled = !e.horta.aberta;
      const f = c ? fase(c, agora) : -1, ripa = c ? f === 3 : false;
      const chave = c ? `${c.id}|${f}` : `vazio|${semente}`;
      if (chave !== k.chave) { k.chave = chave; k.arte.innerHTML = c ? arte(c.id, f) : arte(semente, 3); }
      k.el.classList.toggle("vazio", !c);
      k.el.classList.toggle("pronta", ripa);
      k.el.classList.toggle("regada", !!(c && c.regou));
      k.el.classList.toggle("alvo", arrancando && !!c);
      if (c) {
        const falta = Math.max(0, (tempoPlanta(c) - (agora - c.plantadoEm)) / 1000);
        escrever(k.tempo, ripa ? "Pronta!" : tempo(falta));
        k.barra.style.width = Math.round(progressoPlanta(c, agora) * 100) + "%";
        escrever(k.bonus, bonusDe(e, i));
        k.el.setAttribute("aria-label", `${p.nome}, ${ripa ? "pronta para colher" : "faltam " + tempo(falta)}${c.regou ? ", regada" : ""}${bonusDe(e, i) ? ", bônus das Três Irmãs " + bonusDe(e, i) : ""}`);
      } else {
        escrever(k.tempo, e.horta.aberta ? "Plantar" : ""); k.barra.style.width = "0%"; escrever(k.bonus, "");
        k.el.setAttribute("aria-label", `Canteiro vazio. Plantar ${planta(semente).nome}`);
      }
    });
  }
  function iniciar(a) { api = a; montar(); }
  return { iniciar, atualizar, prontas };
})();
