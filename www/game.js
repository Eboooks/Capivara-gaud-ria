"use strict";
// Tela, eventos, salvamento e o laço do jogo.
const $ = id => document.getElementById(id);
const CHAVE = "capi.save";
let podeSalvar = true;
let veioDoPao = false;

// ---------- Salvamento ----------
function ler(chave) {
  try {
    const d = JSON.parse(localStorage.getItem(chave));
    return d && typeof d === "object" && Number.isInteger(d.versao) ? d : null;
  } catch { return null; }
}
// Converte o progresso do protótipo anterior (Pão de Queijo Clicker)
function migrarPao(p) {
  const e = novoEstado(), mapa = { colher: "cuia", vo: "vo", forno: "erval", fazenda: "carijo", padaria: "soque", fabrica: "bolicho" };
  e.tutorial = -1; e.saldo = p.saldo; e.totalVida = e.totalSempre = p.total; e.cliques = e.cliquesVida = p.cliques; e.pinhoes = p.dourados;
  for (const [de, para] of Object.entries(mapa)) e.qtd[para] = (p.qtd && p.qtd[de]) || 0;
  veioDoPao = true;
  return validar(e);
}
function carregar() {
  const d = ler(CHAVE) || ler(CHAVE + ".bak");
  if (d) {
    if (d.versao > VERSAO) { podeSalvar = false; return novoEstado(); } // não sobrescrever versão mais nova
    return validar(d);
  }
  const pao = ler("pdq.save");
  return pao && pao.versao === 1 ? migrarPao(pao) : novoEstado();
}
function salvar() {
  if (!podeSalvar) return;
  estado.salvoEm = Date.now();
  try {
    if (ler(CHAVE)) localStorage.setItem(CHAVE + ".bak", localStorage.getItem(CHAVE));
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch {
    $("estadoSave").textContent = "Este navegador não deixou salvar. Use Exportar para guardar o progresso.";
  }
}

let estado = carregar();
let efeitos = [];   // {tipo, mult, alvo, fim}
let aves = [];      // chimangos: {el, comido, vida}
let lote = 1;       // 1, 10, 100 ou "max"
let vendendo = false;
let roda = 0;       // medidor da roda de mate (0 a 100), sobe com cliques e esfria sozinho

// ---------- Números ----------
const ESCALAS = ["milhão", "bilhão", "trilhão", "quatrilhão", "quintilhão", "sextilhão", "septilhão", "octilhão", "nonilhão", "decilhão"];
const formatadores = {};
const formato = casas => formatadores[casas] || (formatadores[casas] = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: casas, roundingMode: "floor" }));
function fmt(n, casas = 0) {
  if (n < 1e6) return formato(n < 100 ? casas : 0).format(n);
  const i = Math.floor(Math.log10(n) / 3) - 2;
  if (i >= ESCALAS.length) return n.toExponential(2).replace(".", ",");
  const v = n / 1000 ** (i + 2);
  const nome = v < 2 ? ESCALAS[i] : ESCALAS[i].replace("ão", "ões");
  return formato(2).format(v) + " " + nome;
}
// "em 3 min": quanto falta para juntar um valor com a produção atual
function tempoPara(valor, cps) {
  const falta = valor - estado.saldo;
  if (falta <= 0) return "";
  if (cps <= 0) return "";
  const s = Math.ceil(falta / cps);
  return s < 60 ? `em ${s} s` : s < 3600 ? `em ${Math.ceil(s / 60)} min` : s < 86400 ? `em ${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min` : s < 86400 * 100 ? `em ${Math.floor(s / 86400)} dias` : "vai demorar";
}
function duracao(s) {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h} h ${m} min` : `${m} min ${Math.floor(s % 60)} s`;
}

// ---------- Produção atual (com efeitos e chimangos) ----------
const multEfeitos = tipo => efeitos.filter(f => f.tipo === tipo).reduce((m, f) => m * f.mult, 1);
function producaoCheia() {
  let cps = producaoBase(estado);
  for (const f of efeitos.filter(f => f.tipo === "obra")) {
    const c = CONSTRUCOES.find(c => c.id === f.alvo);
    cps += estado.qtd[c.id] * rendeUm(estado, c) * multGlobal(estado) * (f.mult - 1);
  }
  return cps * multEfeitos("cps") * Clima.ef().prod;
}
const producao = () => producaoCheia() * (1 - aves.length * AJUSTES.chimangoFatia);
const rodaMax = () => 2 + ef(estado).comboMax;
const rodaMult = () => (roda <= 50 ? 1 : 1 + ((roda - 50) / 50) * (rodaMax() - 1));
const clique = (certeira = false) => valorClique(estado, producao()) * multEfeitos("clique") * Clima.ef().clique * rodaMult() * (certeira ? multCerteira(estado) : 1);
function ganhar(n) { estado.saldo += n; estado.totalVida += n; estado.totalSempre += n; }

// ---------- Avisos ----------
const fila = [];
function avisar(texto, tipo = "") {
  if (fila.length > 5) fila.splice(1, 1);
  fila.push({ texto, tipo });
  if (fila.length === 1) mostrarAviso();
}
function mostrarAviso() {
  const a = $("aviso");
  a.textContent = fila[0].texto;
  a.className = "aviso " + fila[0].tipo;
  setTimeout(() => { fila.shift(); a.textContent = ""; if (fila.length) mostrarAviso(); }, fila.length > 2 ? 1500 : 3200);
}

// ---------- Partículas e efeitos ----------
let particulas = 0;
function particula(classe, x, y, texto, vars = {}, pai = $("palco")) {
  if (!estado.animacoes || particulas >= 110) return;
  const el = document.createElement("span");
  el.className = classe; el.textContent = texto;
  el.style.left = x + "px"; el.style.top = y + "px";
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  particulas++;
  pai.append(el);
  setTimeout(() => { el.remove(); particulas--; }, classe.startsWith("chuva") ? 2600 : classe === "folha" || classe === "pena" || classe.startsWith("entrega") ? 1700 : 900);
}
// Estouro de faíscas em cima de um elemento qualquer (compras, pinhão, chimango)
function faiscas(el, quantas = 10, cor = "#ffd23a") {
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < quantas; i++) {
    const a = (i / quantas) * Math.PI * 2 + Math.random(), d = 30 + Math.random() * 60;
    particula("faisca", x, y, "", { "--dx": Math.cos(a) * d + "px", "--dy": Math.sin(a) * d + "px", "--cor": cor }, document.body);
  }
}
function chuva(classe, quantas) {
  const largura = $("palco").clientWidth;
  for (let i = 0; i < quantas; i++) {
    particula("chuva " + classe, Math.random() * largura, -20, "", { "--atraso": Math.random() * 0.9 + "s", "--dx": Math.random() * 60 - 30 + "px", "--dy": $("palco").clientHeight + "px" });
  }
}
function classeBreve(el, classe, ms) {
  el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe);
  setTimeout(() => el.classList.remove(classe), ms);
}
// Cara da capivara: contente quando cevam, de espanto na certeira (cada cara tem o seu relógio)
const rostos = {};
function rosto(classe, ms) {
  $("capivara").classList.add(classe);
  clearTimeout(rostos[classe]);
  rostos[classe] = setTimeout(() => $("capivara").classList.remove(classe), ms);
}
const tremer = () => { if (estado.animacoes) classeBreve(document.querySelector(".campo"), "treme", 500); };

// ---------- Montagem da loja ----------
const linhas = new Map();
for (const c of CONSTRUCOES) {
  const li = document.createElement("li");
  li.innerHTML = `<button type="button" class="item" id="comprar-${c.id}"><span class="ico">${ICONES[c.id]}</span><b></b><span class="qtd" id="qtd-${c.id}">0</span><span class="preco"></span><span class="rende"></span><span class="barra"><i></i></span></button><button type="button" class="subir" id="subir-${c.id}" hidden></button>`;
  const [botao, subir] = li.children;
  botao.addEventListener("click", () => negociar(c));
  subir.addEventListener("click", () => {
    const custo = estado.niveis[c.id] + 1;
    if (estado.rapaduras < custo) return;
    estado.rapaduras -= custo; estado.niveis[c.id]++;
    faiscas(subir, 14, "#c98a3a");
    Som.toca("melhoria"); atualizar(); salvar();
  });
  $("loja").append(li);
  linhas.set(c.id, { li, botao, subir });
}
function negociar(c) {
  if (vendendo) {
    const k = Math.min(lote === "max" ? estado.qtd[c.id] : lote, estado.qtd[c.id]);
    if (!k) return;
    estado.saldo += valorVenda(estado, c, k); // venda não conta como mate cevado
    estado.qtd[c.id] -= k;
    Som.toca("venda");
  } else {
    if (!podeConstruir(estado, c)) return;
    const k = lote === "max" ? maximoCompravel(estado, c) : lote;
    const p = precoLote(estado, c, k);
    if (!k || estado.saldo < p) return;
    estado.saldo -= p; estado.qtd[c.id] += k;
    const { botao } = linhas.get(c.id);
    faiscas(botao.querySelector(".ico"), 10);
    classeBreve(botao, "comprou", 450);
    Som.toca("compra");
  }
  atualizar(); salvar();
}
for (const b of document.querySelectorAll("[data-lote]")) {
  b.addEventListener("click", () => { lote = b.dataset.lote === "max" ? "max" : Number(b.dataset.lote); marcarModo(); atualizar(); });
}
for (const b of document.querySelectorAll("[data-modo]")) {
  b.addEventListener("click", () => { vendendo = b.dataset.modo === "vender"; marcarModo(); atualizar(); });
}
function marcarModo() {
  for (const b of document.querySelectorAll("[data-lote]")) b.setAttribute("aria-pressed", String(b.dataset.lote === String(lote)));
  for (const b of document.querySelectorAll("[data-modo]")) b.setAttribute("aria-pressed", String((b.dataset.modo === "vender") === vendendo));
}

// Recria uma lista só quando o conjunto de itens muda (não perde cliques nem foco)
const assinaturas = {};
function redesenhar(id, chave, criar) {
  if (assinaturas[id] === chave) return;
  assinaturas[id] = chave;
  $(id).replaceChildren(...criar());
}
function cartao(id, classe, titulo, texto, aoClicar) {
  const b = document.createElement("button");
  b.type = "button"; b.id = id; b.className = classe;
  const t = document.createElement("b"), s = document.createElement("span");
  t.textContent = titulo; s.textContent = texto;
  b.append(t, s);
  if (aoClicar) b.addEventListener("click", aoClicar);
  return b;
}
function desenharMelhorias(cps) {
  const todas = podeMelhorar(estado) ? MELHORIAS.filter(m => !temMelhoria(estado, m.id) && m.libera(estado)).sort((a, b) => a.preco - b.preco) : [];
  const lista = todas.slice(0, 6);
  redesenhar("melhorias", lista.map(m => m.id).join() + ef(estado).descontoMelhoria, () => lista.map(m => {
    const b = cartao("melhoria-" + m.id, "melhoria", m.nome, m.texto, () => comprarMelhoria(m));
    const ico = document.createElement("i"), preco = document.createElement("em"), barra = document.createElement("span");
    ico.className = "ico";
    ico.innerHTML = ICONES[m.tipo === "construcao" ? m.alvo : m.tipo] || ICONES.mate;
    preco.textContent = `Custa ${fmt(precoMelhoria(estado, m))}`;
    barra.className = "barra"; barra.append(document.createElement("i"));
    b.prepend(ico); b.append(preco, barra);
    return b;
  }));
  for (const m of lista) {
    const b = $("melhoria-" + m.id), p = precoMelhoria(estado, m);
    b.disabled = estado.saldo < p;
    const quando = tempoPara(p, cps);
    escrever(b.querySelector("em"), `Custa ${fmt(p)}` + (quando ? ` · ${quando}` : ""));
    b.querySelector(".barra i").style.width = Math.min(100, (estado.saldo / p) * 100) + "%";
  }
  $("semMelhorias").hidden = lista.length > 0;
  escrever($("semMelhorias"), podeMelhorar(estado) ? "Compre construções e ceve mais mate para liberar melhorias." : "Desafio Sem frescura: nada de melhorias nesta vida.");
  $("maisMelhorias").textContent = todas.length > lista.length ? `E mais ${todas.length - lista.length} esperando na fila.` : "";
  $("comprarTudo").hidden = !todas.length || precoMelhoria(estado, todas[0]) > estado.saldo;
}
function comprarMelhoria(m) {
  const preco = precoMelhoria(estado, m);
  if (!podeMelhorar(estado) || estado.saldo < preco || temMelhoria(estado, m.id)) return false;
  estado.saldo -= preco;
  estado.melhorias.push(m.id);
  const b = $("melhoria-" + m.id);
  if (b) faiscas(b, 16);
  Som.toca("melhoria");
  atualizar(); salvar();
  return true;
}
$("comprarTudo").addEventListener("click", () => {
  MELHORIAS.filter(m => !temMelhoria(estado, m.id) && m.libera(estado)).sort((a, b) => a.preco - b.preco).forEach(comprarMelhoria);
});

// ---------- Conquistas, galpão e números ----------
function conferirConquistas() {
  for (const c of CONQUISTAS) {
    if (!estado.conquistas.includes(c.id) && c.ok(estado)) {
      estado.conquistas.push(c.id);
      avisar("Conquista: " + c.nome, "conquista");
      Som.toca("conquista");
    }
  }
}
function desenharConquistas() {
  redesenhar("conquistas", estado.conquistas.join(), () => CONQUISTAS.map(c => {
    const li = document.createElement("li"), ganha = estado.conquistas.includes(c.id);
    li.innerHTML = "<b></b><span></span>";
    li.firstChild.textContent = ganha ? c.nome : "???";
    li.lastChild.textContent = c.texto;
    if (ganha) li.className = "ganha";
    return li;
  }));
  $("contaConquistas").textContent = `${estado.conquistas.length} de ${CONQUISTAS.length}`;
  $("tradicao").textContent = Math.round(tradicao(estado) * 100) + "%";
}
function desenharTropeada() {
  const ganho = ganhoTropeada(estado);
  $("nivel").textContent = fmt(estado.nivel);
  $("esporas").textContent = fmt(estado.esporas);
  $("esporasNome").textContent = estado.esporas === 1 ? "espora" : "esporas";
  $("ganho").textContent = fmt(ganho);
  $("ganhoEsporas").textContent = fmt(esporasDaTropeada(estado));
  $("falta").textContent = fmt(Math.ceil(totalPara(nivelDe(estado.totalSempre) + 1) - estado.totalSempre));
  $("tropear").disabled = ganho < 1;
  escrever($("resumoEstrelas"), `${estado.eternas.length} de ${ETERNAS.length} estrelas acesas`);
  desenharDesafios();
}

// ---------- Desafios ----------
function desenharDesafios() {
  const trava = estado.tropeadas < 1;
  escrever($("desafiosNota"), trava ? "Os desafios abrem depois da tua primeira tropeada."
    : "Um desafio é uma tropeada com regra: tu recomeça (levando as esporas que já tiver direito). Vencendo, o prêmio fica pra sempre.");
  redesenhar("desafios", `${trava}|${estado.desafio}|${estado.feitos.join()}`, () => DESAFIOS.map(d => {
    const feito = estado.feitos.includes(d.id), ativo = estado.desafio === d.id;
    const b = cartao("desafio-" + d.id, "desafio" + (feito ? " feito" : ""), d.nome, d.texto);
    const meta = document.createElement("span"), premio = document.createElement("em");
    meta.textContent = `Meta: ${fmt(d.meta)} mates na mesma vida. Prêmio: ${d.premio}.`;
    premio.textContent = feito ? "Vencido ✓" : ativo ? "Valendo agora" : "Começar";
    b.append(meta, premio);
    b.disabled = trava || feito || !!estado.desafio;
    if (!b.disabled) confirmar(b, "Clique de novo: recomeça a vida", () => partirDesafio(d), premio);
    return b;
  }));
}
function partirDesafio(d) {
  if (estado.desafio || estado.feitos.includes(d.id) || estado.tropeadas < 1) return;
  aves.slice().forEach(espantar);
  estado = comecarDesafio(estado, d.id);
  reiniciarTela();
  avisar(`Desafio ${d.nome} valendo!`, "ouro");
}
function desenharDesafioAtivo() {
  const d = DESAFIOS.find(x => x.id === estado.desafio), caixa = $("desafioAtivo");
  caixa.hidden = !d;
  if (!d) return;
  escrever(caixa.querySelector("span"), `${d.nome}: ${fmt(Math.floor(Math.min(estado.totalVida, d.meta)))} de ${fmt(d.meta)}`);
  caixa.querySelector("b").style.width = Math.min(100, (estado.totalVida / d.meta) * 100) + "%";
}
function conferirDesafio() {
  const d = desafioVencido(estado);
  if (!d) return;
  estado.feitos.push(d.id);
  estado.desafio = null;
  avisar(`Desafio ${d.nome} vencido! ${d.premio}.`, "ouro");
  chuva("pinha", 24);
  Som.toca("estrela");
  salvar();
}
function comprarEterna(u) {
  if (temEterna(estado, u.id) || estado.esporas < u.custo || (u.requer && !temEterna(estado, u.requer))) return false;
  estado.esporas -= u.custo;
  estado.eternas.push(u.id);
  darIniciais(estado);
  estado.saldo += u.ef.mates || 0;
  faiscas($("eterna-" + u.id), 22, u.ramo < 0 ? "#fff3b0" : RAMOS[u.ramo][2]);
  Som.toca("estrela");
  atualizar(); salvar();
  return true;
}
function desenharNumeros() {
  const dados = [
    ["Mates cevados nesta vida", fmt(Math.floor(estado.totalVida))],
    ["Mates cevados em todas as vidas", fmt(Math.floor(estado.totalSempre))],
    ["Produção por segundo", fmt(producao(), 1)],
    ["Maior produção já vista", fmt(estado.cpsMax, 1)],
    ["Cliques na capivara", fmt(estado.cliques)],
    ["Cevadas certeiras", `${fmt(estado.certeiras)} (chance ${Math.round(chanceCerteira(estado, Clima.ef().certeira) * 100)}%, vale ${multCerteira(estado)}x)`],
    ["Pinhões dourados pegos", fmt(estado.pinhoes)],
    ["Chimangos espantados", fmt(estado.chimangos)],
    ["Construções", fmt(Object.values(estado.qtd).reduce((a, b) => a + b, 0))],
    ["Melhorias compradas", `${estado.melhorias.length} de ${MELHORIAS.length}`],
    ["Estrelas acesas", `${estado.eternas.length} de ${ETERNAS.length}`],
    ["Tropeadas feitas", fmt(estado.tropeadas)],
    ["Boitatás pegos", fmt(estado.boitatas)],
    ["Presentes abertos", fmt(estado.presentes)],
    ["Causos resolvidos", fmt(estado.causosVistos)],
    ["Desafios vencidos", `${estado.feitos.length} de ${DESAFIOS.length}`],
    ["Tempo de jogo", duracao(estado.tempo)],
  ];
  redesenhar("numeros", "fixo", () => dados.flatMap(([k]) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = k;
    return [dt, dd];
  }));
  $("numeros").querySelectorAll("dd").forEach((dd, i) => escrever(dd, dados[i][1]));
}

// ---------- Atualização ----------
const escrever = (el, texto) => { if (el.textContent !== texto) el.textContent = texto; };
let aba = "loja";
for (const b of document.querySelectorAll("[data-aba]")) {
  b.addEventListener("click", () => {
    aba = b.dataset.aba;
    for (const x of document.querySelectorAll("[data-aba]")) x.setAttribute("aria-selected", String(x === b));
    for (const p of document.querySelectorAll("[data-painel]")) p.hidden = p.dataset.painel !== aba;
    atualizar();
  });
}
function atualizar() {
  const cps = producao();
  estado.cpsMax = Math.max(estado.cpsMax, producaoBase(estado));
  conferirDesafio();
  conferirConquistas();
  const saldo = Math.floor(estado.saldo);
  escrever($("saldo"), fmt(saldo));
  escrever($("saldoNome"), saldo === 1 ? "mate" : "mates");
  escrever($("saldoMini"), fmt(saldo));
  escrever($("porSegundo"), fmt(cps, 1));
  escrever($("porClique"), fmt(clique(), 1));
  $("porSegundo").parentElement.classList.toggle("comido", aves.length > 0);
  $("rapaduras").hidden = !estado.rapaduraDesde;
  escrever($("rapaduras"), `Rapaduras: ${estado.rapaduras}`);
  desenharBonus();
  desenharRoda();
  Paisagem.atualizar(estado.qtd, estado.animacoes, ehNatal(estado));
  Roupas.conferir();
  Roupas.vestir();
  desenharDesafioAtivo();
  $("abaJogos").classList.toggle("chama", Minijogos.prontos() > 0 || Horta.prontas() > 0);
  Clima.atualizar();
  Horta.atualizar(aba);
  Diario.atualizar();

  if (aba === "loja") {
    let visiveis = 0;
    CONSTRUCOES.forEach((c, i) => {
      const { li, botao, subir } = linhas.get(c.id);
      // Construções aparecem aos poucos, como no original do gênero
      const conhecida = estado.qtd[c.id] > 0 || estado.totalVida >= c.preco * 0.6 || i < 2;
      li.hidden = !conhecida && ++visiveis > 2;
      const k = vendendo ? Math.min(lote === "max" ? estado.qtd[c.id] : lote, estado.qtd[c.id])
        : lote === "max" ? Math.max(1, maximoCompravel(estado, c)) : lote;
      const valor = vendendo ? valorVenda(estado, c, k) : precoLote(estado, c, k);
      escrever(botao.querySelector("b"), conhecida ? c.nome : "???");
      escrever(botao.querySelector(".qtd"), String(estado.qtd[c.id]));
      const quando = vendendo ? "" : tempoPara(valor, cps);
      escrever(botao.querySelector(".preco"), `${vendendo ? "Vender" : "Comprar"} ${k} por ${fmt(valor)}` + (quando ? ` · ${quando}` : ""));
      const nivel = estado.niveis[c.id] ? ` Nível ${estado.niveis[c.id]}.` : "";
      const um = rendeUm(estado, c) * multGlobal(estado), total = um * estado.qtd[c.id], tudo = producaoBase(estado);
      const parte = total && tudo ? ` Juntas: ${fmt(total, 1)}/s (${total / tudo < 0.01 ? "<1" : Math.round((total / tudo) * 100)}%).` : "";
      const proibida = !podeConstruir(estado, c);
      escrever(botao.querySelector(".rende"), proibida ? "Fora deste desafio." : conhecida ? `${c.texto} Cada: ${fmt(um, 1)}/s.${parte}${nivel}` : "Ceve mais mate para descobrir.");
      botao.disabled = vendendo ? k < 1 : proibida || estado.saldo < valor;
      botao.classList.toggle("pode", !vendendo && !botao.disabled);
      botao.classList.toggle("oculta", !conhecida);
      botao.querySelector(".barra i").style.width = vendendo ? "0%" : Math.min(100, (estado.saldo / valor) * 100) + "%";
      subir.hidden = !estado.rapaduraDesde || !estado.qtd[c.id];
      escrever(subir, `Subir de nível (${estado.niveis[c.id] + 1} rapadura)`);
      subir.disabled = estado.rapaduras < estado.niveis[c.id] + 1;
    });
    $("capataz").hidden = estado.tropeadas < 1;
    $("ligarCapataz").setAttribute("aria-pressed", String(estado.capataz));
    escrever($("ligarCapataz"), "Capataz: " + (estado.capataz ? "ligado" : "desligado"));
    desenharMelhorias(cps);
  } else if (aba === "jogos") Minijogos.atualizar();
  else if (aba === "conquistas") desenharConquistas();
  else if (aba === "tropeada") desenharTropeada();
  else desenharNumeros();
  $("abaTropeada").classList.toggle("chama", ganhoTropeada(estado) > 0);
}
function desenharBonus() {
  const caixa = $("bonus"), chave = efeitos.map(f => f.nome).join("|");
  caixa.hidden = !efeitos.length;
  document.querySelector(".campo").classList.toggle("dourado", efeitos.length > 0);
  redesenhar("bonus", chave, () => efeitos.map(() => {
    const d = document.createElement("div");
    d.innerHTML = "<span></span><i></i>";
    return d;
  }));
  efeitos.forEach((f, i) => {
    const resta = Math.max(0, f.fim - Date.now());
    escrever(caixa.children[i].firstChild, `${f.nome} (${Math.ceil(resta / 1000)} s)`);
    caixa.children[i].lastChild.style.width = Math.min(100, (resta / (f.dur * 1000)) * 100) + "%";
  });
}
function desenharRoda() {
  const m = rodaMult(), caixa = $("roda");
  caixa.hidden = roda < 4;
  caixa.querySelector("b").style.width = roda + "%";
  escrever(caixa.querySelector("strong"), "x" + m.toLocaleString("pt-BR", { maximumFractionDigits: 1 }));
  caixa.classList.toggle("quente", m > 1);
  $("capivara").classList.toggle("animada", m > 1);
}
function aplicarOpcoes() {
  $("som").textContent = "Som: " + (estado.som ? "ligado" : "desligado");
  $("movimento").textContent = "Animações: " + (estado.animacoes ? "ligadas" : "desligadas");
  $("segurar").textContent = "Segurar para cevar: " + (estado.segurar ? "ligado" : "desligado");
  document.body.classList.toggle("parado", !estado.animacoes);
  $("festa").textContent = "Natal: " + { auto: "automático", sim: "sempre", nao: "desligado" }[estado.festa];
  $("gaita").setAttribute("aria-pressed", String(estado.musica));
  $("gaita").setAttribute("aria-label", estado.musica ? "Desligar a música de gaita" : "Ligar a música de gaita");
  $("capatazMelhorias").checked = estado.capatazMelhorias;
  Som.efeitos(estado.som);
  Som.ligarMusica(estado.musica);
  $("nomeEstancia").value = estado.nome;
}

// ---------- Clique na capivara ----------
// O "click" do navegador só sai do primeiro dedo que encosta na tela. Por isso cada dedo
// é contado quando levanta (pointerup); o "click" fica pro teclado e leitor de tela.
// Com "segurar", dedo parado na capivara vai cevando sozinho (o toque que segurou não conta de novo).
let ultimoToque = -Infinity;
function aoTocar(el, fazer, segurar) {
  const dedos = new Map(); // pointerId -> { espera, volta, segurou }
  const parar = id => {
    const d = dedos.get(id);
    if (!d) return null;
    clearTimeout(d.espera); clearInterval(d.volta);
    dedos.delete(id);
    el.classList.toggle("segurando", [...dedos.values()].some(x => x.segurou));
    return d;
  };
  el.classList.add("tocavel");
  el.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    const d = { segurou: false };
    dedos.set(e.pointerId, d);
    if (segurar) d.espera = setTimeout(() => {
      if (!segurar.pode()) return;
      d.segurou = true; el.classList.add("segurando");
      d.volta = setInterval(() => { if (segurar.pode()) segurar.fazer(e); }, AJUSTES.segurarCada);
    }, AJUSTES.segurarEspera);
  });
  el.addEventListener("pointercancel", e => parar(e.pointerId)); // virou rolagem
  el.addEventListener("pointerleave", e => parar(e.pointerId));
  el.addEventListener("pointerup", e => {
    const d = parar(e.pointerId);
    if (d && !d.segurou) { ultimoToque = performance.now(); fazer(e); }
    else if (d) ultimoToque = performance.now();
  });
  el.addEventListener("touchend", e => { if (e.cancelable) e.preventDefault(); }); // sem "click fantasma" no que ficar embaixo
  el.addEventListener("contextmenu", e => e.preventDefault()); // dedo parado não abre o menu do navegador
  el.addEventListener("click", e => { if (e.detail === 0 || performance.now() - ultimoToque > 500) fazer(e); });
  addEventListener("blur", () => { for (const id of [...dedos.keys()]) parar(id); });
}
function ponto(el, e) {
  const palco = $("palco").getBoundingClientRect(), r = el.getBoundingClientRect();
  const teclado = !e || (e.type === "click" && e.detail === 0);
  return [(teclado ? r.left + r.width / 2 : e.clientX) - palco.left, (teclado ? r.top + r.height / 3 : e.clientY) - palco.top];
}
// Mantém um texto centralizado em x sem sair do palco (meia = metade da largura que ele pode ocupar)
const noPalco = (x, meia) => Math.min(Math.max(x, meia), Math.max(meia, $("palco").clientWidth - meia));
const vibrar = padrao => { if (estado.animacoes && navigator.vibrate) { try { navigator.vibrate(padrao); } catch { /* sem vibração */ } } };
$("capivara").addEventListener("keydown", e => { if (e.repeat) e.preventDefault(); });

// Um carinho na capivara. "segurado" é o que vem do dedo parado: rende menos e não tem certeira.
function cevar(e, segurado = false) {
  const antes = rodaMult();
  roda = Math.min(100, roda + subidaRoda(estado) * (segurado ? AJUSTES.segurarValor : 1));
  const certa = !segurado && Math.random() < chanceCerteira(estado, Clima.ef().certeira);
  const mult = rodaMult();
  const ganho = clique(certa) * (segurado ? AJUSTES.segurarValor : 1);
  ganhar(ganho);
  const cevou = estado.desafio !== "semclique";
  if (cevou) { estado.cliques++; estado.cliquesVida++; if (certa) estado.certeiras++; }
  const [x, y] = ponto($("capivara"), e);
  const forte = mult > 1 || multEfeitos("clique") > 1;
  if (!cevou) particula("sobe", x - 14, y - 34, "sem clique!", { "--dx": (Math.random() * 70 - 35) + "px" });
  else if (certa) {
    particula("sobe certeira", noPalco(x, 120), y - 50, "CERTEIRA! +" + fmt(ganho, 1), { "--dx": (Math.random() * 40 - 20) + "px" });
    particula("anel grande", x, y, "");
    faiscas($("capivara"), 14, "#ffe066"); Som.toca("certeira"); vibrar([18, 30, 18]);
  } else if (segurado) {
    if (Math.random() < 0.5) particula("sobe", x - 14, y - 34, "+" + fmt(ganho, 1), { "--dx": (Math.random() * 70 - 35) + "px" });
  } else particula(forte ? "sobe forte" : "sobe", x - 14, y - 34, "+" + fmt(ganho, 1), { "--dx": (Math.random() * 70 - 35) + "px" });
  if (!certa) particula("anel", x, y, "");
  const pr = $("palco").getBoundingClientRect(), cr = $("capivara").getBoundingClientRect();
  for (let i = 0; i < (segurado ? 1 : certa ? 9 : mult > 1 ? 7 : 4); i++) {
    if (i % 3 === 2) { particula("gota", x, y, "", { "--dx": (Math.random() * 120 - 60) + "px", "--dy": (30 + Math.random() * 90) + "px" }); continue; }
    // a folha desce do alto, entre as orelhas e o chapéu, e vai aparecendo aos poucos (não surge no ponto do toque)
    const fx = cr.left - pr.left + cr.width * (0.22 + Math.random() * 0.56), fy = cr.top - pr.top - cr.height * 0.04;
    particula("folha", fx, fy, "", { "--dx": (Math.random() * 90 - 45) + "px", "--dy": (cr.height * (0.35 + Math.random() * 0.4)) + "px", "--giro": (Math.random() * 300 - 150) + "deg", "--atraso": Math.random() * 0.15 + "s" });
  }
  if (cevou && estado.cliquesVida % AJUSTES.redondo === 0) {
    const premio = Math.max(ganho * 20, producao() * 1.5);
    ganhar(premio);
    particula("sobe forte centro", noPalco(x, 130), y - 100, "Carinho redondo! +" + fmt(premio, 1), { "--dx": "0px" });
    Som.toca("redondo");
  }
  if (antes < rodaMax() && mult >= rodaMax()) { avisar("Roda de mate fechada!", "ouro"); chuva("mate", 18); }
  classeBreve($("capivara"), "amassa", 220);
  if (cevou) rosto(certa ? "espanto" : "feliz", certa ? 700 : 450);
  if (!certa) Som.toca("clique", roda);
  if (!segurado && !certa) vibrar(6);
  atualizar();
}
aoTocar($("capivara"), e => cevar(e), { pode: () => estado.segurar && estado.desafio !== "semclique", fazer: e => cevar(e, true) });

// ---------- Pinhão dourado ----------
let proximoPinhao = Date.now() + AJUSTES.pinhaoPrimeiro * 1000, somePinhao = 0;
function agendarPinhao() {
  const f = ef(estado).pinhaoIntervalo * (temMelhoria(estado, "faro") ? 0.7 : 1) * Clima.ef().pinhao;
  proximoPinhao = Date.now() + (AJUSTES.pinhaoMin + Math.random() * (AJUSTES.pinhaoMax - AJUSTES.pinhaoMin)) * 1000 * f;
}
function cuidarPinhao(agora) {
  const b = $("pinhao");
  if (b.hidden && agora >= proximoPinhao && $("constelacao").hidden && !Janela.aberta && estado.desafio !== "inverno") {
    b.style.left = (6 + Math.random() * 74) + "%";
    b.style.top = (30 + Math.random() * 52) + "%";
    b.hidden = false;
    somePinhao = agora + (13 + ef(estado).pinhaoVisivel) * 1000;
    Som.toca("brilho");
  } else if (!b.hidden && agora >= somePinhao) { b.hidden = true; agendarPinhao(); }
}
function ligarEfeito(tipo, mult, segundos, nome, alvo) {
  const dur = segundos * (temMelhoria(estado, "pacoca") ? 1.3 : 1) * ef(estado).pinhaoDur;
  efeitos = efeitos.filter(f => f.nome !== nome);
  efeitos.push({ tipo, mult, alvo, nome, dur, fim: Date.now() + dur * 1000 });
  avisar(`${nome}! Por ${Math.round(dur)} segundos.`, "ouro");
}
function pegarPinhao(sorteio = Math.random()) {
  faiscas($("pinhao"), 24);
  $("pinhao").hidden = true;
  agendarPinhao();
  estado.pinhoes++;
  const grandes = CONSTRUCOES.filter(c => estado.qtd[c.id] >= 10);
  const mateada = 7 + ef(estado).mateada;
  if (producaoBase(estado) > 0 && sorteio < 0.45) ligarEfeito("cps", mateada, 77, `Mateada: produção ${mateada}x`);
  else if (sorteio < 0.55 && estado.cliques >= 50) ligarEfeito("clique", 777, 13, "Gaitada: clique 777x");
  else if (sorteio < 0.65 && grandes.length) {
    const c = grandes[Math.floor(Math.random() * grandes.length)];
    ligarEfeito("obra", 1 + estado.qtd[c.id] * 0.1, 30, "Rodeio em " + c.nome, c.id);
  } else {
    const premio = Math.ceil((Math.min(estado.saldo * 0.15, producaoBase(estado) * 900) + 13) * ef(estado).pinhaoPremio);
    ganhar(premio);
    avisar("Guaiaca cheia: +" + fmt(premio) + " mates", "ouro");
  }
  chuva("pinha", 16);
  tremer();
  Som.toca("brilho");
  atualizar(); salvar();
}
aoTocar($("pinhao"), () => pegarPinhao());

// ---------- Chimangos ----------
let proximaAve = Date.now() + 40000;
function chegarAve() {
  const { chimangoMax: max, chimangoCliques: cliques } = ef(estado);
  if (aves.length >= max) return;
  const ocupados = aves.map(a => a.posto);
  const livres = [...Array(max).keys()].filter(i => !ocupados.includes(i));
  const posto = livres[Math.floor(Math.random() * livres.length)];
  const lado = posto % 2, altura = Math.floor(posto / 2);
  const el = document.createElement("button");
  el.type = "button"; el.className = "chimango" + (lado ? " direita" : "");
  el.setAttribute("aria-label", cliques > 1 ? `Espantar chimango (${cliques} cliques)` : "Espantar chimango");
  el.innerHTML = `<svg viewBox="0 0 64 56" aria-hidden="true"><g stroke="#2a1a0e" stroke-width="3" stroke-linejoin="round"><path d="M8 34 2 46l18-6z" fill="#6b4a2b"/><ellipse cx="28" cy="30" rx="21" ry="15" fill="#c79a63"/><path class="asa" d="M16 26c10-6 24-2 26 10-12 6-24 2-26-10z" fill="#6b4a2b"/><circle cx="45" cy="18" r="12" fill="#e3c28f"/><path d="M53 15c8 0 10 5 8 11l-8-4z" fill="#e9b32f"/><circle cx="47" cy="15" r="2.5" fill="#2a1a0e"/><path d="M24 45v8M34 45v8" fill="none"/></g></svg>`;
  el.style.left = (lado ? 78 : 4) + "%";
  el.style.top = (8 + altura * (max > 8 ? 15 : 23)) + "%";
  const ave = { el, posto, comido: 0, vida: cliques };
  aoTocar(el, () => {
    if (--ave.vida > 0) { assustarAve(ave); return; }
    espantar(ave);
  });
  aves.push(ave);
  $("palco").append(el);
}
// Onde o chimango está, nas coordenadas do palco
function centroAve(ave) {
  const r = ave.el.getBoundingClientRect(), p = $("palco").getBoundingClientRect();
  return [r.left + r.width / 2 - p.left, r.top + r.height / 2 - p.top, r.left + r.width / 2, r.top + r.height / 2];
}
// Penas que soltam do chimango (nascem no corpo dele e caem balançando)
function penas(ave, quantas) {
  const [x, y] = centroAve(ave);
  for (let i = 0; i < quantas; i++) {
    particula("pena", x + Math.random() * 24 - 12, y + Math.random() * 16 - 8, "", { "--dx": (Math.random() * 90 - 45) + "px", "--dy": (40 + Math.random() * 70) + "px", "--giro": (Math.random() * 360 - 180) + "deg", "--atraso": Math.random() * 0.1 + "s" });
  }
}
// Clique que ainda não espantou: o bicho leva um susto, solta penas e pia
function assustarAve(ave) {
  classeBreve(ave.el, "susto", 260);
  classeBreve(ave.el, "levou", 260);
  penas(ave, 5);
  const [x, y] = centroAve(ave);
  particula("sobe piu", x - 14, y - 36, ave.vida > 1 ? `Piu! (${ave.vida})` : "Piu!", { "--dx": (Math.random() * 40 - 20) + "px" });
  Som.toca("ave");
  vibrar(8);
}
function espantar(ave) {
  const volta = Math.floor(ave.comido * (1.1 + ef(estado).chimangoVolta));
  const [x, y, vx, vy] = centroAve(ave);
  aves = aves.filter(a => a !== ave);
  if (estado.animacoes) {
    // o chimango sai voando para o lado e para cima
    const fugindo = ave.el.cloneNode(true);
    fugindo.classList.add("fugindo");
    fugindo.disabled = true; fugindo.removeAttribute("aria-label"); fugindo.tabIndex = -1;
    $("palco").append(fugindo);
    setTimeout(() => fugindo.remove(), 1100);
    penas(ave, 10);
    if (volta > 0) entregarMates(vx, vy, volta);
  }
  faiscas(ave.el, 12, "#c79a63");
  ave.el.remove();
  ganhar(volta);
  estado.chimangos++;
  if (volta > 0) {
    particula("sobe forte centro", Math.max(110, Math.min(x, $("palco").clientWidth - 110)), y - 30, "+" + fmt(volta) + " mates", { "--dx": "0px" });
    avisar(`Chimango devolveu ${fmt(volta)} mates`);
  }
  Som.toca("ave");
  vibrar([10, 20, 10]);
  atualizar();
}
// Os mates que o chimango comeu voltam voando até o placar
function entregarMates(x, y, volta) {
  const alvo = $("saldo").getBoundingClientRect(), tx = alvo.left + alvo.width / 2, ty = alvo.top + alvo.height / 2;
  const quantas = Math.min(18, 6 + Math.floor(Math.log10(volta + 1) * 1.2));
  for (let i = 0; i < quantas; i++) {
    const a = Math.random() * Math.PI * 2, d = 25 + Math.random() * 45;
    particula(i % 4 === 3 ? "entrega ouro" : "entrega", x, y, "", { "--ox": Math.cos(a) * d + "px", "--oy": Math.sin(a) * d - 20 + "px", "--dx": tx - x + "px", "--dy": ty - y + "px", "--atraso": i * 0.035 + "s" }, document.body);
  }
  setTimeout(() => classeBreve(document.querySelector(".placar"), "recebe", 420), 750 + quantas * 35);
}
const limparAves = () => { aves.forEach(a => a.el.remove()); aves = []; };

// ---------- Rapadura ----------
function cuidarRapadura(agora) {
  if (!estado.rapaduraDesde) {
    if (estado.totalSempre >= AJUSTES.rapaduraLibera) { estado.rapaduraDesde = agora; estado.rapaduras++; avisar("Rapadura liberada! A primeira é de presente: abre um minijogo ou sobe uma construção.", "ouro"); }
    return;
  }
  const passo = AJUSTES.rapaduraSegundos * 1000 * ef(estado).rapaduraVel;
  const n = Math.floor((agora - estado.rapaduraDesde) / passo);
  if (n > 0) {
    estado.rapaduras += Math.min(n, 10) * (1 + ef(estado).rapaduraExtra);
    estado.rapaduraDesde += n * passo;
    avisar("Rapadura madura!");
  }
}

// ---------- Tropeada ----------
let fimConfirma = {};
function confirmar(botao, pergunta, acao, rotulo = botao) {
  const original = rotulo.textContent;
  botao.addEventListener("click", () => {
    if (!botao.classList.contains("confirma")) {
      botao.classList.add("confirma");
      rotulo.textContent = pergunta;
      fimConfirma[botao.id] = setTimeout(() => { botao.classList.remove("confirma"); rotulo.textContent = original; }, 4000);
      return;
    }
    clearTimeout(fimConfirma[botao.id]);
    botao.classList.remove("confirma");
    rotulo.textContent = original;
    acao();
  });
}
function reiniciarTela() {
  efeitos = []; limparAves(); fila.splice(1); roda = 0;
  Janela.fechar(); Eventos.limpar();
  delete assinaturas.desafios;
  $("pinhao").hidden = true; agendarPinhao();
  aplicarOpcoes(); atualizar(); salvar();
}
confirmar($("tropear"), "Clique de novo para partir", () => {
  if (ganhoTropeada(estado) < 1) return;
  aves.slice().forEach(espantar);
  const esporas = esporasDaTropeada(estado);
  estado = tropear(estado);
  reiniciarTela();
  avisar(`Boa tropeada! +${esporas} esporas.`, "ouro");
  Constelacao.abrir(true);
});
Constelacao.iniciar({ estado: () => estado, comprar: comprarEterna });
const api = { estado: () => estado, ganhar, avisar, ligarEfeito, faiscas, fmt, duracao, atualizar: () => atualizar(), salvar, aoTocar, pinhaoJa: () => { if ($("pinhao").hidden) proximoPinhao = 0; } };
Eventos.iniciar(api);
Minijogos.iniciar(api);
Roupas.iniciar(api);
Clima.iniciar(api);
Horta.iniciar(api);
Diario.iniciar(api);
// tela inicial e tutorial
let pausadoDesde = 0;
function apagarSave() {
  try { for (const k of [CHAVE, CHAVE + ".bak", "pdq.save", "pdq.save.bak"]) localStorage.removeItem(k); } catch { /* nada salvo */ }
}
const apiInicio = {
  estado: () => estado, fmt, salvar, avisar,
  temProgresso: () => estado.totalSempre > 0 || estado.cliques > 0 || estado.tropeadas > 0,
  novoJogo: () => { apagarSave(); estado = novoEstado(); podeSalvar = true; reiniciarTela(); },
  comecouTutorial: () => {},
  reverTutorial: () => { Tutorial.recomecar(); },
  retomar: () => {
    const d = Date.now() - pausadoDesde;
    if (pausadoDesde && d > 0) for (const f of efeitos) f.fim += d; // o que estava valendo não vence com o jogo parado
    pausadoDesde = 0; ultimo = Date.now(); atualizar(); Tutorial.atualizar();
  },
};
Inicio.iniciar(apiInicio);
Tutorial.iniciar(apiInicio);
$("verCeu").addEventListener("click", () => Constelacao.abrir(false));

// ---------- Opções ----------
$("som").addEventListener("click", () => { estado.som = !estado.som; aplicarOpcoes(); Som.toca("compra"); salvar(); });
$("gaita").addEventListener("click", () => { estado.musica = !estado.musica; aplicarOpcoes(); salvar(); });
$("festa").addEventListener("click", () => {
  estado.festa = { auto: "sim", sim: "nao", nao: "auto" }[estado.festa];
  if (!ehNatal(estado)) $("presente").hidden = true;
  aplicarOpcoes(); atualizar(); salvar();
});
$("movimento").addEventListener("click", () => { estado.animacoes = !estado.animacoes; aplicarOpcoes(); salvar(); });
$("segurar").addEventListener("click", () => { estado.segurar = !estado.segurar; aplicarOpcoes(); salvar(); });
$("nomeEstancia").addEventListener("change", e => { estado.nome = e.target.value.trim().slice(0, 30) || novoEstado().nome; aplicarOpcoes(); salvar(); });
$("exportar").addEventListener("click", () => {
  salvar();
  const codigo = btoa(encodeURIComponent(JSON.stringify(estado)));
  $("codigo").value = codigo;
  $("codigo").select();
  navigator.clipboard?.writeText(codigo).then(() => avisar("Código copiado"), () => avisar("Copie o código da caixa"));
});
$("importar").addEventListener("click", () => {
  try {
    const d = JSON.parse(decodeURIComponent(atob($("codigo").value.trim())));
    if (!Number.isInteger(d.versao) || d.versao > VERSAO) throw new Error("versão");
    estado = validar(d);
    estado.salvoEm = Date.now();
    podeSalvar = true;
    reiniciarTela();
    avisar("Progresso importado");
  } catch { avisar("Esse código não é um progresso válido"); }
});
confirmar($("apagar"), "Clique de novo para apagar tudo", () => {
  apagarSave();
  estado = novoEstado();
  podeSalvar = true;
  reiniciarTela();
  avisar("Progresso apagado");
});

// ---------- Capataz ----------
function capatazTrabalha() {
  if (!estado.capataz || estado.tropeadas < 1) return;
  if (estado.capatazMelhorias && podeMelhorar(estado)) {
    const m = MELHORIAS.filter(m => !temMelhoria(estado, m.id) && m.libera(estado) && precoMelhoria(estado, m) <= estado.saldo)
      .sort((a, b) => a.preco - b.preco)[0];
    if (m) { estado.saldo -= precoMelhoria(estado, m); estado.melhorias.push(m.id); return; }
  }
  const c = escolhaDoCapataz(estado);
  if (c) { estado.saldo -= precoLote(estado, c, 1); estado.qtd[c.id]++; }
}
$("ligarCapataz").addEventListener("click", () => { estado.capataz = !estado.capataz; atualizar(); salvar(); });
$("capatazMelhorias").addEventListener("change", e => { estado.capatazMelhorias = e.target.checked; salvar(); });
confirmar($("largarDesafio"), "Largar mesmo?", () => {
  estado.desafio = null;
  delete assinaturas.desafios;
  avisar("Desafio largado. A vida segue sem a regra.");
  atualizar(); salvar();
});

// ---------- Laço principal ----------
function produzirAusente(segundos) {
  const { taxa, limite } = regraAusente(estado);
  const ganho = Math.floor(producaoBase(estado) * Math.min(segundos, limite) * taxa);
  const antes = estado.rapaduras;
  cuidarRapadura(Date.now());
  if (ganho > 0) ganhar(ganho);
  if (segundos < 300 || (!ganho && estado.rapaduras === antes)) {
    if (ganho > 0) avisar(`Enquanto tu estava fora, cevaram ${fmt(ganho)} mates.`);
    return;
  }
  const { h } = Janela;
  const linhas = [["Tempo fora", duracao(segundos)], ["Mates cevados", fmt(ganho)], ["Rendimento na ausência", `${Math.round(taxa * 100)}% por até ${limite / 3600} h`]];
  if (estado.rapaduras > antes) linhas.push(["Rapaduras maduras", String(estado.rapaduras - antes)]);
  Janela.abrir({
    nome: "Bem-vindo de volta", fechar: "Buenas, bora cevar",
    conteudo: [h("p", {}, segundos > limite ? "A peonada parou antes de tu voltar. Algumas estrelas aumentam esse limite." : "A peonada segurou as pontas enquanto tu estava fora."),
      h("dl", { class: "grade" }, ...linhas.flatMap(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]))],
  });
}
let ultimo = Date.now(), proximoCapataz = 0;
setInterval(() => {
  const agora = Date.now(), dt = Math.max(0, (agora - ultimo) / 1000);
  ultimo = agora;
  if (Inicio.aberto) { if (!pausadoDesde) pausadoDesde = agora; Tutorial.atualizar(); return; } // menu aberto: jogo parado
  efeitos = efeitos.filter(f => f.fim > agora);
  roda = Math.max(0, roda - AJUSTES.comboEsfria * ef(estado).comboFrio * Math.min(dt, 1));
  if (dt > 60) produzirAusente(dt);
  else {
    estado.tempo += dt;
    const cheia = producaoCheia();
    for (const a of aves) a.comido += cheia * AJUSTES.chimangoFatia * dt;
    ganhar(producao() * dt);
  }
  cuidarPinhao(agora);
  cuidarRapadura(agora);
  Eventos.cuidar(agora, $("constelacao").hidden && !Janela.aberta && !document.hidden && !Tutorial.ativo);
  if (agora >= proximoCapataz) { capatazTrabalha(); proximoCapataz = agora + 400; }
  if (agora >= proximaAve) {
    if (estado.totalVida >= AJUSTES.chimangoLibera) chegarAve();
    proximaAve = agora + 40000 + Math.random() * 60000;
  }
  atualizar();
  Tutorial.atualizar();
  if (!$("constelacao").hidden) Constelacao.atualizar();
}, 100);
let causo = 0;
function proximoCauso() {
  const lista = CAUSOS.filter(([min]) => estado.totalVida >= min).slice(-5).map(([, t]) => t);
  if (ehNatal(estado)) lista.splice(1, 0, ...CAUSOS_NATAL);
  $("causo").textContent = lista[causo++ % lista.length];
}
setInterval(proximoCauso, 9000);
setInterval(salvar, 10000);
addEventListener("pagehide", salvar);
document.addEventListener("visibilitychange", () => { if (document.hidden) salvar(); });
window.claude?.hot?.snapshot(() => { salvar(); return {}; });

const ausente = (Date.now() - estado.salvoEm) / 1000;
Inicio.abrir(true); // a tela inicial segura a janela de boas-vindas até a pessoa tocar em Continuar
if (ausente > 60) produzirAusente(ausente);
Inicio.resumir();
if (veioDoPao) avisar("Teu progresso do pão de queijo virou mate.");
if (!podeSalvar) $("estadoSave").textContent = "Há um progresso de uma versão mais nova. Nada será sobrescrito.";
aplicarOpcoes();
marcarModo();
proximoCauso();
atualizar();
