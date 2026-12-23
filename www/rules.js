"use strict";
// Regras puras: recebem o estado e devolvem números. Não tocam na tela.
if (typeof require !== "undefined") Object.assign(globalThis, require("./data.js"));

const VERSAO = 3; // campos novos e opcionais não mudam a versão: o validar completa o que faltar
const novoEstado = () => ({
  versao: VERSAO, nome: "Querência da Capivara", tutorial: 0, // tutorial: passo atual, ou -1 quando já foi feito ou pulado
  saldo: 0, totalVida: 0, totalSempre: 0, cpsMax: 0,
  cliques: 0, cliquesVida: 0, certeiras: 0, pinhoes: 0, chimangos: 0, tropeadas: 0, tempo: 0,
  nivel: 0, esporas: 0, eternas: [],
  rapaduras: 0, rapaduraDesde: 0, niveis: Object.fromEntries(CONSTRUCOES.map(c => [c.id, 0])),
  qtd: Object.fromEntries(CONSTRUCOES.map(c => [c.id, 0])),
  melhorias: [], conquistas: [], diaVisto: "", sequencia: 0, melhorSequencia: 0, som: true, animacoes: true, segurar: true, salvoEm: Date.now(),
  // festa e surpresas
  festa: "auto", boitatas: 0, presentes: 0, causosVistos: 0,
  // minijogos
  jogos: [], espera: {}, cevadas: 0, ginetes: 0, tavas: 0,
  // desafios e capataz
  desafio: null, feitos: [], capataz: false, capatazMelhorias: true,
  // coleção
  roupa: { chapeu: "padrao", lenco: "vermelho", bombacha: "verde" }, guardadas: [], musica: false,
  horta: { aberta: false, canteiros: Array(9).fill(null), colheitas: 0, flores: 0 },
});

const temEterna = (e, id) => e.eternas.includes(id);
const temMelhoria = (e, id) => e.melhorias.includes(id);
const meus = (e, tipo) => MELHORIAS.filter(m => m.tipo === tipo && e.melhorias.includes(m.id));

// Soma os efeitos das estrelas compradas
const BASE = { prod: 1, clique: 1, cliquePct: 0, pinhaoIntervalo: 1, pinhaoDur: 1, pinhaoVisivel: 0, pinhaoPremio: 1, mateada: 0,
  ausenteTaxa: 0.5, ausenteHoras: 8, cuia: 1, mates: 0, desconto: 1, descontoMelhoria: 1, venda: 0, tradicao: 0, nivelBonus: 0, porObra: 0,
  rapaduraVel: 1, rapaduraNivel: 0, rapaduraExtra: 0, chimangoVolta: 0, chimangoCliques: 3, chimangoMax: 8, comboMax: 0, comboFrio: 1, espora: 0,
  certeiraChance: 0, certeiraMult: 0, comboSobe: 1 };
const MULTIPLICA = ["prod", "clique", "pinhaoIntervalo", "pinhaoDur", "pinhaoPremio", "desconto", "descontoMelhoria", "rapaduraVel", "comboFrio", "cuia", "comboSobe"];
const MAIOR = ["ausenteTaxa", "ausenteHoras", "chimangoMax"];
let cacheChave = null, cacheEf = null;
function ef(e) {
  const semCeu = e.desafio === "ceunublado"; // neste desafio as estrelas não valem
  const chave = (semCeu ? "-" : e.eternas.join()) + "|" + e.feitos.join();
  if (chave === cacheChave) return cacheEf;
  const r = { ...BASE, ini: {} };
  const fontes = [...(semCeu ? [] : ETERNAS.filter(u => e.eternas.includes(u.id))), ...DESAFIOS.filter(d => e.feitos.includes(d.id))];
  for (const u of fontes) {
    for (const [k, v] of Object.entries(u.ef)) {
      if (k === "ini") for (const [id, n] of Object.entries(v)) r.ini[id] = Math.max(r.ini[id] || 0, n);
      else if (MULTIPLICA.includes(k)) r[k] *= v;
      else if (MAIOR.includes(k)) r[k] = Math.max(r[k], v);
      else if (k === "chimangoCliques") r[k] = Math.min(r[k], v);
      else r[k] += v;
    }
  }
  cacheChave = chave;
  return (cacheEf = r);
}
const tradicao = e => e.conquistas.length * (AJUSTES.tradicaoPorConquista + ef(e).tradicao);
const obras = e => Object.values(e.qtd).reduce((a, b) => a + b, 0);
const precoMelhoria = (e, m) => Math.ceil(m.preco * ef(e).descontoMelhoria);

function rendeUm(e, c) {
  const dobras = MELHORIAS.filter(m => m.alvo === c.id && e.melhorias.includes(m.id)).length;
  return c.rende * (c.id === "cuia" ? ef(e).cuia : 1) * 2 ** dobras * (1 + (0.01 + ef(e).rapaduraNivel) * e.niveis[c.id]);
}
function multGlobal(e) {
  let m = 1 + meus(e, "global").reduce((t, x) => t + x.pct, 0);
  for (const c of meus(e, "cusco")) m *= 1 + tradicao(e) * c.k;
  m *= 1 + e.nivel * (AJUSTES.bonusPorNivel + ef(e).nivelBonus);
  m *= ef(e).prod * (1 + obras(e) * ef(e).porObra);
  if (e.desafio === "inverno") m *= 0.5;
  return m;
}
const producaoBase = e => CONSTRUCOES.reduce((t, c) => t + e.qtd[c.id] * rendeUm(e, c), 0) * multGlobal(e);

function valorClique(e, cps) {
  if (e.desafio === "semclique") return 0;
  const v = 2 ** meus(e, "clique2").length * ef(e).clique;
  return v + (meus(e, "cliquePct").length * 0.01 + ef(e).cliquePct) * cps;
}

// Cevada certeira e roda de mate
const chanceCerteira = (e, extra = 0) => (e.desafio === "semclique" ? 0 : Math.min(0.6, AJUSTES.certeiraBase + extra + ef(e).certeiraChance + meus(e, "certeira").reduce((t, m) => t + m.pct, 0)));
const multCerteira = e => AJUSTES.certeiraMult + ef(e).certeiraMult + meus(e, "certeiraMult").reduce((t, m) => t + m.pct, 0);
const subidaRoda = e => AJUSTES.comboPorClique * 1.5 ** meus(e, "comboSobe").length * ef(e).comboSobe;

// ---------- Clima ----------
const estacaoDe = (data = new Date()) => [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][data.getMonth()];
function sorteioInteiro(n) { // mesmo número, mesmo resultado, em qualquer aparelho
  n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}
// A sequência parte de um sorteio puro 48 períodos atrás e segue sem repetir o anterior. Cadeias que
// começam em pontos diferentes logo coincidem, então o resultado é igual em qualquer aparelho
// e o mesmo tempo praticamente nunca vem duas vezes seguidas.
const cacheClima = new Map();
function climaDoPeriodo(n) {
  if (cacheClima.has(n)) return cacheClima.get(n);
  let anterior = null, c = null;
  for (let k = n - 48; k <= n; k++) {
    const est = estacaoDe(new Date(k * AJUSTES.climaSegundos * 1000));
    const lista = CLIMAS.filter(x => x.peso[est] > 0 && (!anterior || x.id !== anterior.id));
    const total = lista.reduce((t, x) => t + x.peso[est], 0);
    let r = sorteioInteiro(k) * total;
    c = lista[lista.length - 1];
    for (const x of lista) { r -= x.peso[est]; if (r < 0) { c = x; break; } }
    anterior = c;
  }
  if (cacheClima.size > 2000) cacheClima.clear();
  cacheClima.set(n, c);
  return c;
}
// O clima valendo em "ms" (milissegundos): { clima, fim, estacao }
function climaEm(ms = Date.now()) {
  const dur = AJUSTES.climaSegundos * 1000, n = Math.floor(ms / dur);
  return { clima: climaDoPeriodo(n), fim: (n + 1) * dur, estacao: estacaoDe(new Date(ms)) };
}
const efClima = c => ({ prod: 1, clique: 1, pinhao: 1, certeira: 0, ...c.ef });

// ---------- Horta ----------
const planta = id => PLANTAS.find(p => p.id === id);
const IRMAS = ["milho", "feijao", "abobora"];
function vizinhas(i) { // as até 8 casas em volta, na grade 3x3
  const x = i % 3, y = Math.floor(i / 3), r = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const nx = x + dx, ny = y + dy;
    if ((dx || dy) && nx >= 0 && nx < 3 && ny >= 0 && ny < 3) r.push(ny * 3 + nx);
  }
  return r;
}
const tempoPlanta = c => planta(c.id).min * 60000 * (c.regou ? AJUSTES.hortaRega : 1);
const progressoPlanta = (c, agora) => Math.max(0, Math.min(1, (agora - c.plantadoEm) / tempoPlanta(c)));
const plantaPronta = (c, agora) => !!c && progressoPlanta(c, agora) >= 1;
// quantas das outras duas irmãs estão por perto (0, 1 ou 2)
function irmasPerto(h, i) {
  const c = h.canteiros[i];
  if (!c || !IRMAS.includes(c.id)) return 0;
  return IRMAS.filter(id => id !== c.id && vizinhas(i).some(j => h.canteiros[j] && h.canteiros[j].id === id)).length;
}
function rendimentoPlanta(e, i) {
  const c = e.horta.canteiros[i], p = c && planta(c.id);
  if (!p) return 0;
  const base = Math.max(p.piso, producaoBase(e) * p.min * 60 * AJUSTES.hortaFatia);
  return Math.ceil(base * [1, 1.3, 2.5][irmasPerto(e.horta, i)]);
}
const plantaLiberada = (e, p) => e.totalSempre >= p.libera;
function plantar(e, i, id, agora = Date.now()) {
  const p = planta(id);
  if (!e.horta.aberta || !p || p.flor || !plantaLiberada(e, p) || e.horta.canteiros[i]) return false;
  e.horta.canteiros[i] = { id, plantadoEm: agora, regou: false };
  return true;
}
function regar(e, i, agora = Date.now()) {
  const c = e.horta.canteiros[i];
  if (!c || c.regou || plantaPronta(c, agora)) return false;
  c.regou = true;
  return true;
}
// Colhe os canteiros da lista de uma vez. O bônus das Três Irmãs conta quem estava junto
// quando a colheita começou, então "colher tudo" não faz uma irmã tirar o bônus da outra.
function colherLista(e, indices, agora, sorteio) {
  const prontos = indices.filter(i => plantaPronta(e.horta.canteiros[i], agora));
  const fotos = prontos.map(i => ({ i, p: planta(e.horta.canteiros[i].id), mates: rendimentoPlanta(e, i), trio: irmasPerto(e.horta, i) === 2 }));
  return fotos.map(f => {
    e.horta.canteiros[f.i] = null;
    e.horta.colheitas++;
    const nasceuFlor = f.trio && sorteio() < AJUSTES.hortaFlor;
    if (nasceuFlor) { e.horta.canteiros[f.i] = { id: "flor", plantadoEm: agora, regou: false }; e.horta.flores++; }
    return { indice: f.i, mates: f.mates, planta: f.p, trio: f.trio, flor: f.p.flor === true, pinhao: f.p.pinhao === true, nasceuFlor };
  });
}
// Um canteiro: devolve o que veio, ou null se ainda não dava
function colher(e, i, agora = Date.now(), sorteio = Math.random()) {
  return colherLista(e, [i], agora, () => sorteio)[0] || null;
}
function colherTudo(e, agora = Date.now(), sorteio = Math.random) {
  return colherLista(e, e.horta.canteiros.map((_, i) => i), agora, sorteio);
}
function arrancar(e, i) {
  if (!e.horta.canteiros[i]) return false;
  e.horta.canteiros[i] = null;
  return true;
}
const hortaProntas = (e, agora = Date.now()) => (e.horta.aberta ? e.horta.canteiros.filter(c => plantaPronta(c, agora)).length : 0);

// ---------- Presente do dia ----------
const diaTexto = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function ontemDe(hoje) { const [a, m, d] = hoje.split("-").map(Number); return diaTexto(new Date(a, m - 1, d - 1)); }
const presenteDisponivel = (e, hoje = diaTexto()) => e.diaVisto !== hoje;
// sequência que vale hoje: continua se pegou ontem, senão recomeça
const sequenciaDeHoje = (e, hoje = diaTexto()) => (e.diaVisto === hoje ? e.sequencia : e.diaVisto === ontemDe(hoje) ? e.sequencia + 1 : 1);
function premioDoDia(e, seq) {
  const k = ((seq - 1) % 7) + 1;
  return { k, mates: Math.ceil(Math.max(250 * k, producaoBase(e) * 300 * k)), mateada: k === 7 };
}
function pegarPresente(e, hoje = diaTexto()) {
  if (!presenteDisponivel(e, hoje)) return null;
  const seq = sequenciaDeHoje(e, hoje), premio = premioDoDia(e, seq);
  e.diaVisto = hoje; e.sequencia = seq; e.melhorSequencia = Math.max(e.melhorSequencia, seq);
  return { seq, ...premio };
}

const podeConstruir = (e, c) => e.desafio !== "socuia" || c.id === "cuia";
const podeMelhorar = e => e.desafio !== "semmelhoria";

// Festa de fim de ano: de 15 a 31 de dezembro, ou ligada/desligada nas opções
function ehNatal(e, data = new Date()) {
  return e.festa === "sim" || (e.festa === "auto" && data.getMonth() === 11 && data.getDate() >= 15);
}
// Prêmio em mates equivalente a alguns segundos de produção (com um piso para quem está começando)
const mates = (e, segundos) => Math.ceil(Math.max(producaoBase(e) * segundos, 20 + segundos / 3));

// Sorteio da tava: acertar a força melhora as chances
function sortearTava(forca, sorte = Math.random()) {
  const boa = forca >= 60 && forca <= 75;
  const [ganha, nada] = boa ? [0.5, 0.2] : [0.3, 0.3];
  return sorte < ganha ? "sorte" : sorte < ganha + nada ? "nada" : "culo";
}
const tetoAposta = e => Math.max(100, producaoBase(e) * 1800);
const valorAposta = (e, fatia) => Math.floor(Math.min(e.saldo * fatia, tetoAposta(e)));
function notaAgua(graus) {
  const erro = Math.abs(graus - 75);
  return erro <= 2 ? "ponto" : erro <= 5 ? "bom" : "ruim";
}

// O capataz compra a construção que se paga mais rápido entre as que cabem no saldo
function escolhaDoCapataz(e) {
  let melhor = null, menor = Infinity;
  for (const c of CONSTRUCOES) {
    if (!podeConstruir(e, c)) continue;
    const preco = precoLote(e, c, 1);
    const volta = preco / rendeUm(e, c);
    if (preco <= e.saldo && volta < menor) { menor = volta; melhor = c; }
  }
  return melhor;
}

// Preço de comprar k unidades a partir das n atuais (soma da progressão geométrica)
const fatorPreco = e => ef(e).desconto * (e.desafio === "vidacara" ? 3 : 1);
function precoLote(e, c, k, n = e.qtd[c.id]) {
  const r = AJUSTES.crescimento;
  return Math.ceil(c.preco * fatorPreco(e) * r ** n * (r ** k - 1) / (r - 1));
}
function maximoCompravel(e, c) {
  const r = AJUSTES.crescimento, um = c.preco * fatorPreco(e) * r ** e.qtd[c.id];
  let k = Math.max(0, Math.floor(Math.log(e.saldo * (r - 1) / um + 1) / Math.log(r)));
  while (k > 0 && precoLote(e, c, k) > e.saldo) k--;
  return k;
}
function valorVenda(e, c, k) {
  k = Math.min(k, e.qtd[c.id]);
  return k > 0 ? Math.floor(precoLote(e, c, k, e.qtd[c.id] - k) * (AJUSTES.devolucaoVenda + ef(e).venda)) : 0;
}

const TOTAL_CURVA = AJUSTES.nivelCurva ** 3 * AJUSTES.unidadePrestigio;
const nivelDe = total => (total <= TOTAL_CURVA ? Math.floor(Math.cbrt(total / AJUSTES.unidadePrestigio))
  : Math.floor(AJUSTES.nivelCurva * (total / TOTAL_CURVA) ** (1 / AJUSTES.nivelExpoente)));
const totalPara = nivel => (nivel <= AJUSTES.nivelCurva ? nivel ** 3 * AJUSTES.unidadePrestigio : TOTAL_CURVA * (nivel / AJUSTES.nivelCurva) ** AJUSTES.nivelExpoente);
const ganhoTropeada = e => Math.max(0, nivelDe(e.totalSempre) - e.nivel);
const esporasDaTropeada = e => (ganhoTropeada(e) ? ganhoTropeada(e) + AJUSTES.esporasBase + ef(e).espora : 0);

// Recomeça a vida: mantém o que é eterno
function tropear(e) {
  const ganho = ganhoTropeada(e);
  const n = novoEstado();
  for (const k of ["nome", "totalSempre", "cliques", "certeiras", "pinhoes", "chimangos", "tempo", "eternas", "conquistas",
    "rapaduras", "rapaduraDesde", "niveis", "som", "animacoes", "segurar", "festa", "boitatas", "presentes", "causosVistos",
    "jogos", "espera", "cevadas", "ginetes", "tavas", "horta", "diaVisto", "sequencia", "melhorSequencia", "tutorial", "feitos", "capataz", "capatazMelhorias", "roupa", "guardadas", "musica"]) n[k] = e[k];
  n.nivel = e.nivel + ganho;
  n.esporas = e.esporas + esporasDaTropeada(e);
  n.tropeadas = e.tropeadas + (ganho > 0 ? 1 : 0);
  darIniciais(n);
  n.saldo += ef(n).mates;
  return n;
}
function darIniciais(e) {
  for (const [id, n] of Object.entries(ef(e).ini)) {
    if (e.desafio === "socuia" && id !== "cuia") continue;
    e.qtd[id] = Math.max(e.qtd[id], n);
  }
}
// Um desafio começa uma vida nova (levando as esporas que já tiver direito)
function comecarDesafio(e, id) {
  const n = tropear(e);
  n.desafio = id;
  for (const c of CONSTRUCOES) if (!podeConstruir(n, c)) n.qtd[c.id] = 0;
  if (id === "semclique") n.qtd.cuia = Math.max(n.qtd.cuia, 5);
  if (id === "ceunublado") { for (const c of CONSTRUCOES) n.qtd[c.id] = 0; n.saldo = 0; }
  return n;
}
function desafioVencido(e) {
  const d = DESAFIOS.find(d => d.id === e.desafio);
  return d && e.totalVida >= d.meta ? d : null;
}

const regraAusente = e => ({ taxa: ef(e).ausenteTaxa, limite: ef(e).ausenteHoras * 3600 });

// Lê um objeto salvo e devolve um estado são (ignora o que não reconhece)
function validar(d) {
  const e = novoEstado(), num = v => (Number.isFinite(v) && v >= 0 ? v : 0);
  for (const k of ["saldo", "totalVida", "totalSempre", "cpsMax", "rapaduraDesde", "salvoEm"]) e[k] = num(d[k]);
  for (const k of ["cliques", "cliquesVida", "certeiras", "pinhoes", "chimangos", "tropeadas", "tempo", "nivel", "esporas", "rapaduras",
    "boitatas", "presentes", "causosVistos", "cevadas", "ginetes", "tavas"]) e[k] = Math.floor(num(d[k]));
  for (const c of CONSTRUCOES) {
    e.qtd[c.id] = Math.min(5000, Math.floor(num(d.qtd && d.qtd[c.id])));
    e.niveis[c.id] = Math.min(100, Math.floor(num(d.niveis && d.niveis[c.id])));
  }
  const lista = (v, validos) => (Array.isArray(v) ? [...new Set(v)].filter(id => validos.some(x => x.id === id)) : []);
  e.melhorias = lista(d.melhorias, MELHORIAS);
  e.eternas = lista(d.eternas, ETERNAS);
  e.conquistas = lista(d.conquistas, CONQUISTAS);
  e.tutorial = Number.isInteger(d.tutorial) ? Math.max(-1, Math.min(99, d.tutorial)) : -1; // sem o campo: jogo antigo, não precisa de tutorial
  if (typeof d.nome === "string" && d.nome.trim()) e.nome = d.nome.trim().slice(0, 30);
  e.som = d.som !== false;
  e.animacoes = d.animacoes !== false;
  e.segurar = d.segurar !== false;
  e.festa = ["auto", "sim", "nao"].includes(d.festa) ? d.festa : "auto";
  e.jogos = lista(d.jogos, JOGOS);
  for (const j of JOGOS) {
    const ate = num(d.espera && d.espera[j.id]);
    if (ate) e.espera[j.id] = Math.min(ate, Date.now() + j.espera * 1000);
  }
  e.feitos = lista(d.feitos, DESAFIOS);
  e.desafio = DESAFIOS.some(x => x.id === d.desafio) && !e.feitos.includes(d.desafio) ? d.desafio : null;
  e.capataz = d.capataz === true;
  e.capatazMelhorias = d.capatazMelhorias !== false;
  e.musica = d.musica === true;
  e.diaVisto = typeof d.diaVisto === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.diaVisto) ? d.diaVisto : "";
  e.sequencia = Math.min(9999, Math.floor(num(d.sequencia)));
  e.melhorSequencia = Math.max(e.sequencia, Math.min(9999, Math.floor(num(d.melhorSequencia))));
  const h = d.horta || {};
  e.horta.aberta = h.aberta === true;
  e.horta.colheitas = Math.floor(num(h.colheitas));
  e.horta.flores = Math.floor(num(h.flores));
  if (Array.isArray(h.canteiros)) {
    for (let i = 0; i < 9; i++) {
      const c = h.canteiros[i];
      if (c && planta(c.id)) e.horta.canteiros[i] = { id: c.id, plantadoEm: Math.min(num(c.plantadoEm), Date.now()), regou: c.regou === true };
    }
  }
  const pecas = Object.entries(ROUPAS).flatMap(([tipo, itens]) => itens.map(x => ({ id: `${tipo}:${x.id}` })));
  e.guardadas = lista(d.guardadas, pecas);
  for (const [tipo, itens] of Object.entries(ROUPAS)) {
    const id = d.roupa && d.roupa[tipo];
    if (itens.some(x => x.id === id)) e.roupa[tipo] = id;
  }
  return e;
}

if (typeof module !== "undefined") module.exports = { VERSAO, novoEstado, validar, temEterna, temMelhoria, tradicao, rendeUm, multGlobal,
  producaoBase, valorClique, estacaoDe, sorteioInteiro, climaDoPeriodo, climaEm, efClima, planta, vizinhas, tempoPlanta, progressoPlanta, plantaPronta, irmasPerto, rendimentoPlanta, plantaLiberada, plantar, regar, colher, colherTudo, arrancar, hortaProntas, diaTexto, ontemDe, presenteDisponivel, sequenciaDeHoje, premioDoDia, pegarPresente, chanceCerteira, multCerteira, subidaRoda, podeConstruir, podeMelhorar, ehNatal, mates, sortearTava, valorAposta, notaAgua, escolhaDoCapataz, comecarDesafio, desafioVencido, precoLote, maximoCompravel, valorVenda, nivelDe, totalPara, ganhoTropeada, esporasDaTropeada, tropear, darIniciais, regraAusente, ef, obras, precoMelhoria };
