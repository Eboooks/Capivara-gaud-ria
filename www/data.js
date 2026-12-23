"use strict";
// Todo o conteúdo e o balanceamento do jogo ficam neste arquivo.
const AJUSTES = {
  crescimento: 1.15,        // cada compra encarece a construção em 15%
  devolucaoVenda: 0.25,     // vender devolve 25% do preço
  unidadePrestigio: 1e6,    // nível = raiz cúbica de (total de todas as vidas / isto)
  nivelCurva: 800,          // até este nível o custo cresce com o cubo; daí em diante, com a potência abaixo (fim de jogo mais longo)
  nivelExpoente: 4.0,
  bonusPorNivel: 0.01,      // +1% de produção por nível de tropeada
  tradicaoPorConquista: 0.03,
  rapaduraSegundos: 3600,   // uma rapadura amadurece por hora
  rapaduraLibera: 1e7,     // ao liberar, a primeira já vem de presente
  chimangoLibera: 1e5,
  chimangoFatia: 0.05,
  chimangoMax: 8,
  pinhaoPrimeiro: 60,
  pinhaoMin: 120,
  pinhaoMax: 300,
  esporasBase: 2,           // bônus fixo de cada tropeada, além de 1 por nível novo
  comboPorClique: 3,
  certeiraBase: 0.04,       // chance de uma cevada certeira em cada clique
  certeiraMult: 5,          // quanto ela vale a mais
  redondo: 50,              // a cada tantos cliques vem um carinho redondo
  segurarValor: 0.5,        // segurar o dedo rende metade de um toque, 4 vezes por segundo
  segurarEspera: 380,       // milissegundos de dedo parado até começar a cevar sozinho
  segurarCada: 250,
  climaSegundos: 240,       // o tempo do pampa muda a cada 4 minutos
  hortaLibera: 5e4,         // mates cevados (de todas as vidas) para a vó abrir a horta
  hortaFatia: 0.025,        // uma colheita rende isto, vezes o tempo de crescimento, em produção por segundo
  hortaRega: 0.75,          // planta regada amadurece em 75% do tempo
  hortaFlor: 0.08,          // chance de nascer uma flor-de-ouro ao colher as três irmãs juntas
  comboEsfria: 10,          // pontos perdidos por segundo
  boitataMin: 90,           // espera entre aparições (só de noite)
  boitataMax: 200,
  presenteMin: 45,          // presentes de Natal
  presenteMax: 110,
  causoMin: 150,            // causos com escolha
  causoMax: 320,
};

// ---------- Clima do pampa (igual para todo mundo, muda sozinho; o peso segue a estação: verão, outono, inverno, primavera) ----------
const ESTACOES = ["verão", "outono", "inverno", "primavera"];
const CLIMAS = [
  { id: "sol", nome: "Sol de rachar", icone: "☀️", texto: "Clique vale 25% mais", ef: { clique: 1.25 }, peso: [4, 1, 0, 2] },
  { id: "tempo", nome: "Tempo firme", icone: "🌤️", texto: "Produção +5%", ef: { prod: 1.05 }, peso: [2, 3, 2, 3] },
  { id: "garoa", nome: "Garoa mansa", icone: "🌦️", texto: "Produção +15%", ef: { prod: 1.15 }, peso: [1, 3, 2, 3] },
  { id: "neblina", nome: "Neblina de açude", icone: "🌫️", texto: "Cevada certeira +10% de chance", ef: { certeira: 0.1 }, peso: [0, 3, 2, 2] },
  { id: "minuano", nome: "Vento Minuano", icone: "🌬️", texto: "Pinhão dourado aparece o dobro", ef: { pinhao: 0.5 }, peso: [0, 1, 4, 2] },
  { id: "geada", nome: "Geada branca", icone: "❄️", texto: "Produção +10% e clique +10%", ef: { prod: 1.1, clique: 1.1 }, peso: [0, 1, 4, 0] },
];

// ---------- Horta da Vó: 9 canteiros, plantio de graça, colheita com o tempo ----------
// min = minutos para amadurecer; piso = rendimento mínimo no começo do jogo; irma = uma das Três Irmãs (milho, feijão e abóbora)
const PLANTAS = [
  { id: "erva", nome: "Erva-mate", min: 3, piso: 20, libera: 0, texto: "Cresce depressa e rende o básico." },
  { id: "milho", nome: "Milho", min: 5, piso: 40, libera: 1e5, irma: true, texto: "Uma das Três Irmãs." },
  { id: "feijao", nome: "Feijão", min: 5, piso: 40, libera: 1e6, irma: true, texto: "Uma das Três Irmãs." },
  { id: "abobora", nome: "Abóbora", min: 8, piso: 90, libera: 1e7, irma: true, texto: "Uma das Três Irmãs." },
  { id: "aipim", nome: "Aipim", min: 12, piso: 160, libera: 1e9, texto: "Demora, mas rende um bom prato." },
  { id: "pinheiro", nome: "Pinheiro", min: 20, piso: 240, libera: 1e11, pinhao: true, texto: "Ao colher, um pinhão dourado aparece no campo." },
  { id: "batata", nome: "Batata-doce", min: 15, piso: 400, libera: 1e13, texto: "Vai crescendo por baixo da terra." },
  { id: "moranga", nome: "Moranga", min: 18, piso: 650, libera: 1e15, texto: "Gorda, pesada e doce no ponto." },
  { id: "uva", nome: "Uva-de-serra", min: 25, piso: 1000, libera: 1e17, texto: "Parreira de cacho graúdo." },
  { id: "laranja", nome: "Laranjeira", min: 35, piso: 1800, libera: 1e19, texto: "Demora, mas pesa o balaio." },
  { id: "flor", nome: "Flor-de-ouro", min: 10, piso: 500, libera: Infinity, flor: true, texto: "Nasce sozinha quando as Três Irmãs crescem juntas. Rende muito e traz uma mateada." },
];

const CONSTRUCOES = [
  // id, nome, preço inicial, mates por segundo, descrição
  ["cuia",      "Cuia amiga",            15,     0.2,   "Ceva um mate sozinha, devagarinho."],
  ["vo",        "Vó chimarreira",        120,    1,     "Cuia na mão desde antes de tu nascer."],
  ["erval",     "Erval",                 1100,   8,     "Pé de erva-mate a perder de vista."],
  ["carijo",    "Carijo",                12000,  45,    "Sapeca e seca a erva no jeito antigo."],
  ["soque",     "Soque de erva",         130000, 260,   "Mói a erva dia e noite."],
  ["bolicho",   "Bolicho",               1.4e6,  1400,  "Venda de campanha: erva, fumo e causo."],
  ["ctg",       "CTG",                   1.8e7,  7600,  "Peonada reunida toma mate dobrado."],
  ["fogo",      "Fogo de chão",          2.4e8,  43000, "Onde a água nunca esfria."],
  ["carreta",   "Carreta de boi",        3.2e9,  250000,  "Leva mate a todos os rincões."],
  ["estancia",  "Estância",              4.5e10, 1.5e6, "Campo, gado e chaleira no fogo."],
  ["minuano",   "Cata-vento de Minuano", 7e11,   9.5e6, "O vento frio pede mais um mate."],
  ["chaleira",  "Chaleira do tempo",     1.1e13, 6e7,   "Busca mates que ainda vão ser cevados."],
  ["rodeio",    "Rodeio de Vacaria",     3.6e15, 3.8e8, "Peões do estado inteiro cevam juntos."],
  ["usina",     "Usina do Guaíba",       8e16, 2.4e9, "Hidrelétrica de água quente."],
  ["ferrovia",  "Ferrovia da Erva",      2.4e18, 1.5e10, "Trem de erva do Planalto ao porto."],
  ["porto",     "Porto de Rio Grande",   7e19,   1e11,  "Navios de erva para o mundo todo."],
  ["observatorio", "Observatório do Cruzeiro", 1.2e21, 7e11, "Mira as estrelas e acha mais erva."],
  ["portal",    "Portal do Boitatá",     2.2e22, 5e12,  "Fogo que vem de outro tempo."],
  ["querencia", "Querência Eterna",      4e23,   3.6e13, "O pampa inteiro numa cuia."],
].map(([id, nome, preco, rende, texto]) => ({ id, nome, preco, rende, texto }));

// ---------- Melhorias (valem só na vida atual) ----------
const MELHORIAS = [];
const NIVEIS = [[1, 10, "Primeiro trato"], [5, 50, "Capricho"], [25, 500, "Serviço tri bom"], [50, 50000, "Jeito bagual"],
  [100, 5e6, "Fama de rodeio"], [150, 5e8, "Tradição de família"], [200, 5e10, "Lenda do pampa"],
  [75, 3e6, "Tropa afinada"], [125, 3e8, "Querência unida"]];
for (const c of CONSTRUCOES) {
  NIVEIS.forEach(([qtd, fator, selo], i) => MELHORIAS.push({
    id: `${c.id}-${i}`, tipo: "construcao", alvo: c.id, nome: `${selo}: ${c.nome}`, texto: `${c.nome} rende o dobro`,
    preco: c.preco * fator, libera: e => e.qtd[c.id] >= qtd,
  }));
}
[["Pata ligeira", 100, 1], ["Pata calejada", 500, 50], ["Pata de ferro", 10000, 200], ["Pata de aço", 3e5, 600], ["Pata de rocha", 3e8, 2000], ["Pata do Minuano", 3e11, 5000],
  ["Pata de basalto", 3e14, 12000], ["Pata de trovão", 3e17, 30000],
  ["Pata de cometa", 3e20, 75000], ["Pata do Cruzeiro", 3e23, 200000]].forEach(([nome, preco, cliques], i) =>
  MELHORIAS.push({ id: "clique-" + i, tipo: "clique2", nome, texto: "Clique vale o dobro", preco, libera: e => e.cliquesVida >= cliques }));
[["Tapa de relho", 5e4], ["Golpe de boleadeira", 5e6], ["Laço certeiro", 5e8], ["Espora afiada", 5e10],
  ["Rebenque de tropeiro", 5e12], ["Laço de campeiro", 5e14], ["Boleadeira de ouro", 5e16], ["Mão de estancieiro", 5e18]].forEach(([nome, preco], i) =>
  MELHORIAS.push({ id: "pct-" + i, tipo: "cliquePct", nome, texto: "Cada clique ganha +1% da produção", preco, libera: e => e.totalVida >= preco / 5 }));
[["Erva moída grossa", 1e4, 5], ["Erva com carqueja", 1e5, 5], ["Cuia de porongo curado", 1e6, 5], ["Bomba de prata", 1e7, 10],
  ["Erva de barbaquá", 1e8, 10], ["Água no ponto", 1e9, 10], ["Térmica de guerra", 1e10, 10], ["Mate doce da vó", 1e11, 10],
  ["Erva da Serra", 1e12, 15], ["Chimarrão cósmico", 1e14, 15],
  ["Água de sanga", 3e3, 3], ["Erva socada fresca", 3e4, 4], ["Bomba de alpaca", 3e5, 5], ["Cuia de chifre", 3e6, 5],
  ["Erva de altitude", 1e15, 20], ["Chimarrão de estância", 1e16, 20], ["Mate da Querência", 1e17, 25], ["Água benta do pampa", 1e18, 25],
  ["Erva do Cruzeiro", 1e19, 30], ["Cuia dos ancestrais", 1e20, 30], ["Chimarrão do infinito", 1e22, 40], ["Mate primordial", 1e24, 50]].forEach(([nome, preco, pct], i) =>
  MELHORIAS.push({ id: "erva-" + i, tipo: "global", pct: pct / 100, nome, texto: `Toda a produção +${pct}%`, preco, libera: e => e.totalVida >= preco / 2 }));
// Cevada certeira: chance extra, valor extra, e a roda de mate que enche mais rápido
[["Olho de tiro", 2e3, 100, 0.04], ["Pontaria de ginete", 5e5, 800, 0.06], ["Mira de gavião", 5e8, 3000, 0.08],
  ["Faro de perdigueiro", 5e11, 8000, 0.06], ["Olho de boleadeira", 5e14, 20000, 0.06]].forEach(([nome, preco, cliques, pct], i) =>
  MELHORIAS.push({ id: "certa-" + i, tipo: "certeira", pct, nome, texto: `Cevada certeira: +${pct * 100}% de chance`, preco, libera: e => e.cliquesVida >= cliques }));
[["Mão pesada", 5e4, 300, 3], ["Mão de trovão", 5e9, 4000, 4], ["Mão de tempestade", 5e12, 10000, 5], ["Mão do Minuano", 5e16, 30000, 6]].forEach(([nome, preco, cliques, pct], i) =>
  MELHORIAS.push({ id: "pesada-" + i, tipo: "certeiraMult", pct, nome, texto: `A cevada certeira vale +${pct}x`, preco, libera: e => e.cliquesVida >= cliques }));
[["Pulso firme", 3e3, 150], ["Mão de relógio", 5e6, 1000], ["Pulso de relâmpago", 5e9, 5000], ["Punho de trovão", 5e13, 20000]].forEach(([nome, preco, cliques], i) =>
  MELHORIAS.push({ id: "pulso-" + i, tipo: "comboSobe", nome, texto: "A roda de mate enche 50% mais rápido", preco, libera: e => e.cliquesVida >= cliques }));
// Cuscos: transformam conquistas (tradição) em produção
[["Cusco de galpão", 9e6, 10, 0.1], ["Cusco campeiro", 9e8, 20, 0.125], ["Cusco pastor", 9e10, 32, 0.15], ["Cusco ovelheiro bagual", 9e12, 44, 0.2],
  ["Cusco guasca", 9e14, 56, 0.06], ["Cusco farejador", 9e16, 70, 0.07], ["Cusco lendário", 9e18, 90, 0.08]]
  .forEach(([nome, preco, conq, k], i) => MELHORIAS.push({ id: "cusco-" + i, tipo: "cusco", k, nome,
    texto: "A tradição das conquistas vira produção", preco, libera: e => e.conquistas.length >= conq }));
MELHORIAS.push(
  { id: "faro", tipo: "pinhaoFreq", nome: "Faro de capivara", texto: "Pinhão dourado aparece mais vezes", preco: 1e7, libera: e => e.pinhoes >= 3 },
  { id: "pacoca", tipo: "pinhaoDur", nome: "Paçoca de pinhão", texto: "Efeitos do pinhão duram 30% mais", preco: 1e9, libera: e => e.pinhoes >= 7 },
);

// ---------- Constelação (comprada com esporas, fica para sempre) ----------
// Cada ramo é uma constelação; a ordem da lista é a ordem das estrelas. ef = efeitos (veja rules.js).
const RAMOS = [
  ["campo", "Cruzeiro do Campo", "#8fe38a", [
    ["pasto", "Pasto bom", "Produção +10%", { prod: 1.1 }],
    ["matilha", "Matilha de cuscos", "Produção +25%", { prod: 1.25 }],
    ["aguada", "Aguada fresca", "Produção +15%", { prod: 1.15 }],
    ["povoado", "Povoado unido", "+0,1% de produção por construção", { porObra: 0.001 }],
    ["prosa", "Prosa de galpão", "Cada conquista dá +1% a mais de tradição", { tradicao: 0.01 }],
    ["safra", "Safra farta", "Produção +30%", { prod: 1.3 }],
    ["lenda", "Lenda da capivara", "Produção em dobro", { prod: 2 }],
    ["pampa", "Pampa sem fim", "Cada nível de tropeada vale +0,5% a mais", { nivelBonus: 0.005 }],
    ["chuva", "Chuva de bênçãos", "Produção +25%", { prod: 1.25 }],
    ["terra", "Terra roxa", "+0,1% de produção por construção", { porObra: 0.001 }],
    ["eterno", "Pampa eterno", "Produção +50%", { prod: 1.5 }],
  ]],
  ["casco", "Boleadeira do Casco", "#ffb26b", [
    ["calo", "Casco calejado", "Clique vale o dobro", { clique: 2 }],
    ["munheca", "Munheca de domador", "Clique +50%", { clique: 1.5 }],
    ["tento", "Tento trançado", "Cada clique ganha +1% da produção", { cliquePct: 0.01 }],
    ["roda", "Roda animada", "A roda de mate chega a 3x", { comboMax: 1 }],
    ["rebenque", "Rebenque de prata", "Clique vale o dobro", { clique: 2 }],
    ["gineteada", "Gineteada", "A roda de mate esfria 40% mais devagar", { comboFrio: 0.6 }],
    ["laco", "Laço de doze braças", "Cada clique ganha +2% da produção", { cliquePct: 0.02 }],
    ["domador", "Mão de domador", "Clique vale o triplo", { clique: 3 }],
    ["calejado", "Mão calejada de lida", "Clique vale o dobro", { clique: 2 }],
    ["lacador", "Laçador de fama", "Cada clique ganha +3% da produção", { cliquePct: 0.03 }],
    ["mestre", "Mestre domador", "Clique vale o triplo", { clique: 3 }],
  ]],
  ["pinhao", "Pinheiro da Sorte", "#ffe066", [
    ["sorte", "Sorte de tropeiro", "Pinhão dourado aparece 30% mais", { pinhaoIntervalo: 0.7 }],
    ["sapecada", "Sapecada eterna", "Efeitos do pinhão duram 50% mais", { pinhaoDur: 1.5 }],
    ["olho", "Olho de coruja", "Pinhão fica 5 segundos a mais na tela", { pinhaoVisivel: 5 }],
    ["guaiaca", "Guaiaca funda", "Guaiaca cheia paga 50% mais", { pinhaoPremio: 1.5 }],
    ["vento", "Vento no pinheiral", "Pinhão aparece 15% mais", { pinhaoIntervalo: 0.85 }],
    ["brasa", "Brasa mansa", "Efeitos duram 25% mais", { pinhaoDur: 1.25 }],
    ["mateada", "Mateada de gala", "A Mateada vai de 7x para 10x", { mateada: 3 }],
    ["pinheiral", "Pinheiral dourado", "Guaiaca cheia paga o dobro", { pinhaoPremio: 2 }],
    ["sereno", "Sereno de pinhão", "Pinhão aparece 20% mais", { pinhaoIntervalo: 0.8 }],
    ["pinhal", "Pinhal sem fim", "Efeitos duram 50% mais", { pinhaoDur: 1.5 }],
    ["gala", "Mateada de rei", "A Mateada vai de 10x para 15x", { mateada: 5 }],
  ]],
  ["querencia", "Carreta da Querência", "#8fd0ff", [
    ["caseiro", "Caseiro fiel", "Ausente: produz 70% por até 12 horas", { ausenteTaxa: 0.7, ausenteHoras: 12 }],
    ["mala", "Mala de garupa", "Começa cada vida com 10 cuias", { ini: { cuia: 10 } }],
    ["vovo", "Vó que acompanha", "Começa cada vida com 5 vós", { ini: { vo: 5 } }],
    ["madrugada", "Peão madrugador", "Ausente: produz 90% por até 24 horas", { ausenteTaxa: 0.9, ausenteHoras: 24 }],
    ["muda", "Mudas na garupa", "Começa cada vida com 5 ervais", { ini: { erval: 5 } }],
    ["pedemeia", "Pé-de-meia", "Ganha 50 mil mates agora e a cada vida", { mates: 50000 }],
    ["capataz", "Posteiro de confiança", "Ausente: produz 100% por até 72 horas", { ausenteTaxa: 1, ausenteHoras: 72 }],
    ["herdeiro", "Herdeiro da tropa", "+3 esporas extras por tropeada", { espora: 3 }],
    ["carijoHerd", "Carijo de herança", "Começa cada vida com 10 carijos", { ini: { carijo: 10 } }],
    ["bolichoHerd", "Bolicho de herança", "Começa cada vida com 5 bolichos", { ini: { bolicho: 5 } }],
    ["estancieiro", "Herança de estancieiro", "Ganha 500 milhões de mates agora e a cada vida", { mates: 5e8 }],
  ]],
  ["bolicho", "Balança do Bolicho", "#e6a8ff", [
    ["fiado", "Fiado no bolicho", "Construções custam 5% menos", { desconto: 0.95 }],
    ["caderneta", "Caderneta", "Melhorias custam 5% menos", { descontoMelhoria: 0.95 }],
    ["troca", "Troca justa", "Vender devolve 40%", { venda: 0.15 }],
    ["atacado", "Preço de atacado", "Construções custam 5% menos", { desconto: 0.95 }],
    ["leilao", "Olho de leiloeiro", "Melhorias custam 10% menos", { descontoMelhoria: 0.9 }],
    ["brique", "Rei do brique", "Vender devolve 60%", { venda: 0.2 }],
    ["socio", "Sócio do bolicho", "Construções custam 7% menos", { desconto: 0.93 }],
    ["cofre", "Cofre da estância", "Produção +40%", { prod: 1.4 }],
    ["porteira", "Porteira aberta", "Construções custam 7% menos", { desconto: 0.93 }],
    ["balcao", "Balcão de cedro", "Melhorias custam 10% menos", { descontoMelhoria: 0.9 }],
    ["tesouro", "Tesouro do bolicho", "Produção +30%", { prod: 1.3 }],
  ]],
  ["galpao", "Tacho do Galpão", "#ff8d8d", [
    ["tacho", "Tacho de cobre", "Rapadura amadurece 2x mais rápido", { rapaduraVel: 0.5 }],
    ["passaro", "Laço de chimango", "Chimango devolve 1,5x o que comeu", { chimangoVolta: 0.4 }],
    ["melado", "Melado no ponto", "Cada nível de rapadura vale +1% a mais", { rapaduraNivel: 0.01 }],
    ["espantalho", "Espantalho", "Um clique já espanta o chimango", { chimangoCliques: 1 }],
    ["arapuca", "Arapuca", "Chimango devolve mais 0,5x", { chimangoVolta: 0.5 }],
    ["formas", "Formas dobradas", "Cada safra dá +1 rapadura", { rapaduraExtra: 1 }],
    ["revoada", "Revoada", "Cabem 12 chimangos (e todos devolvem)", { chimangoMax: 12 }],
    ["doceira", "Doceira de mão cheia", "Cada nível de rapadura vale +2% a mais", { rapaduraNivel: 0.02 }],
    ["alambique", "Alambique de melado", "Rapadura amadurece 2x mais rápido", { rapaduraVel: 0.5 }],
    ["safrao", "Safra em dobro", "Cada safra dá +2 rapaduras", { rapaduraExtra: 2 }],
    ["confeiteira", "Confeiteira do pampa", "Cada nível de rapadura vale +3% a mais", { rapaduraNivel: 0.03 }],
  ]],
  ["cruzeiro", "Cruzeiro do Sul", "#7fe0d4", [
    ["alvorada", "Alvorada de cuia", "Clique vale 50% mais", { clique: 1.5 }],
    ["sentinela", "Pontaria de sentinela", "Cevada certeira: +4% de chance", { certeiraChance: 0.04 }],
    ["peso", "Mão pesada do sul", "A cevada certeira vale +2x", { certeiraMult: 2 }],
    ["pulso", "Pulso de aço", "A roda de mate enche 25% mais rápido", { comboSobe: 1.25 }],
    ["tentoOuro", "Tento de ouro", "Cada clique ganha +1% da produção", { cliquePct: 0.01 }],
    ["tresCuias", "Roda de quatro cuias", "A roda de mate chega a 4x", { comboMax: 1 }],
    ["sulAbsoluto", "Sul absoluto", "Clique vale o dobro", { clique: 2 }],
    ["aguia", "Olho de águia", "Cevada certeira: +4% de chance", { certeiraChance: 0.04 }],
    ["relampago", "Mate relâmpago", "Cada clique ganha +2% da produção", { cliquePct: 0.02 }],
    ["gauchoVelho", "Mão de gaúcho velho", "A cevada certeira vale +3x", { certeiraMult: 3 }],
    ["cruzSul", "Cruz do Sul", "Clique vale o triplo", { clique: 3 }],
  ]],
];

// ---------- Segunda leva: o ramo continua e ganha galhos (150 estrelas) ----------
// O texto de cada estrela nova sai do efeito, para nome e número nunca ficarem diferentes.
const PLURAL_OBRA = { cuia: "cuias", vo: "vós", erval: "ervais", carijo: "carijos", soque: "soques de erva", bolicho: "bolichos", ctg: "CTGs" };
function descreve(ef) {
  const p = n => String(+(n * 100).toFixed(2)).replace(".", ",");
  const q = n => String(+n.toFixed(2)).replace(".", ",");
  const mates = n => n >= 1e9 ? `${q(n / 1e9)} ${n >= 2e9 ? "bilhões" : "bilhão"}` : n >= 1e6 ? `${q(n / 1e6)} milhões` : `${q(n / 1e3)} mil`;
  const t = [];
  for (const [k, v] of Object.entries(ef)) {
    t.push({
      prod: () => `Produção +${p(v - 1)}%`,
      clique: () => v === 2 ? "Clique vale o dobro" : v === 3 ? "Clique vale o triplo" : `Clique vale ${p(v - 1)}% mais`,
      cliquePct: () => `Cada clique ganha +${p(v)}% da produção`,
      porObra: () => `+${p(v)}% de produção por construção`,
      tradicao: () => `Cada conquista dá +${p(v)}% a mais de tradição`,
      nivelBonus: () => `Cada nível de tropeada vale +${p(v)}% a mais`,
      cuia: () => `A Cuia amiga rende ${p(v - 1)}% mais`,
      comboMax: () => `A roda de mate chega a +${v}x no máximo`,
      comboFrio: () => `A roda de mate esfria ${p(1 - v)}% mais devagar`,
      comboSobe: () => `A roda de mate enche ${p(v - 1)}% mais rápido`,
      certeiraChance: () => `Cevada certeira: +${p(v)}% de chance`,
      certeiraMult: () => `A cevada certeira vale +${q(v)}x`,
      pinhaoIntervalo: () => `Pinhão dourado aparece ${p(1 - v)}% mais`,
      pinhaoDur: () => `Efeitos do pinhão duram ${p(v - 1)}% mais`,
      pinhaoVisivel: () => `Pinhão fica ${v} segundos a mais na tela`,
      pinhaoPremio: () => `Guaiaca cheia paga ${p(v - 1)}% mais`,
      mateada: () => `A Mateada vale +${v}x`,
      ausenteTaxa: () => `Ausente: produz ${p(v)}% por até ${ef.ausenteHoras} horas`,
      ausenteHoras: () => null,
      ini: () => `Começa cada vida com ${Object.entries(v).map(([id, n]) => `${n} ${PLURAL_OBRA[id] || id}`).join(" e ")}`,
      mates: () => `Ganha ${mates(v)} de mates agora e a cada vida`,
      espora: () => `+${v} esporas extras por tropeada`,
      desconto: () => `Construções custam ${p(1 - v)}% menos`,
      descontoMelhoria: () => `Melhorias custam ${p(1 - v)}% menos`,
      venda: () => `Vender devolve ${p(v)}% a mais`,
      rapaduraVel: () => `Rapadura amadurece ${p(1 - v)}% mais rápido`,
      rapaduraNivel: () => `Cada nível de rapadura vale +${p(v)}% a mais`,
      rapaduraExtra: () => `Cada safra dá +${v} ${v === 1 ? "rapadura" : "rapaduras"}`,
      chimangoVolta: () => `Chimango devolve mais ${q(v)}x do que comeu`,
    }[k]?.());
  }
  return t.filter(Boolean).join(". ");
}

// [nome, efeito] na ordem do ramo; entram depois da 11ª estrela de cada um
const MAIS_ESTRELAS = {
  campo: [
    ["Coxilha fértil", { prod: 1.1 }], ["Mangueira cheia", { porObra: 0.0005 }], ["Rebanho gordo", { prod: 1.12 }], ["Aguaceiro de março", { cuia: 1.5 }],
    ["Campo de fartura", { prod: 1.15 }], ["Prosa de fogo de chão", { tradicao: 0.005 }], ["Verão de estância", { prod: 1.2 }], ["Pampa dourado", { nivelBonus: 0.002 }],
  ],
  casco: [
    ["Palma de couro", { clique: 1.2 }], ["Tento de seda", { cliquePct: 0.005 }], ["Boleadeira certeira", { clique: 1.25 }], ["Mão de laço", { cliquePct: 0.01 }],
    ["Rédea firme", { clique: 1.3 }], ["Doma de potro", { comboMax: 1 }], ["Mestre de rodeio", { clique: 1.5 }], ["Rei da doma", { cliquePct: 0.015 }],
  ],
  pinhao: [
    ["Pinhal alto", { pinhaoIntervalo: 0.92 }], ["Pinha graúda", { pinhaoPremio: 1.2 }], ["Brasa de pinhão", { pinhaoDur: 1.15 }], ["Pinheiro-mestre", { mateada: 2 }],
    ["Sapeco de inverno", { pinhaoVisivel: 4 }], ["Pinhal fechado", { pinhaoIntervalo: 0.9 }], ["Pinhão de ouro puro", { pinhaoPremio: 1.5 }], ["Mateada de lenda", { mateada: 5 }],
  ],
  querencia: [
    ["Posteiro de longe", { ausenteTaxa: 1.1, ausenteHoras: 96 }], ["Mala cheia", { ini: { cuia: 40, vo: 20 } }], ["Paiol de milho", { mates: 5e9 }], ["Herdeiro de peso", { espora: 10 }],
    ["Casa grande", { ini: { erval: 25, carijo: 25 } }], ["Estância de longe", { ausenteTaxa: 1.25, ausenteHoras: 168 }], ["Sesmaria", { mates: 2e11 }],
  ],
  bolicho: [
    ["Balança de ouro", { desconto: 0.97 }], ["Fiador de confiança", { descontoMelhoria: 0.95 }], ["Atacadista", { desconto: 0.97 }], ["Cofre de ferro", { prod: 1.15 }],
    ["Brique de luxo", { venda: 0.1 }], ["Sócio majoritário", { desconto: 0.97 }], ["Banqueiro do pampa", { prod: 1.2 }],
  ],
  galpao: [
    ["Tacho novo", { rapaduraVel: 0.9 }], ["Laço de couro cru", { chimangoVolta: 0.3 }], ["Melado grosso", { rapaduraNivel: 0.01 }], ["Caixa de rapadura", { rapaduraExtra: 1 }],
    ["Espantalho de palha", { chimangoVolta: 0.3 }], ["Forno de barro", { rapaduraVel: 0.9 }], ["Doce de leite do pampa", { rapaduraNivel: 0.02 }],
  ],
  cruzeiro: [
    ["Estrela-guia", { clique: 1.25 }], ["Constância", { certeiraChance: 0.03 }], ["Mão de sul", { certeiraMult: 1 }], ["Cinturão", { comboMax: 1 }],
    ["Pulso de relâmpago", { comboSobe: 1.15 }], ["Cruz maior", { cliquePct: 0.01 }], ["Cruzeiro eterno", { clique: 1.5 }],
  ],
};
for (const [ramoId, lista] of Object.entries(MAIS_ESTRELAS)) {
  const estrelas = RAMOS.find(r => r[0] === ramoId)[3];
  lista.forEach(([nome, ef], i) => estrelas.push([`${ramoId}-${estrelas.length + 1}`, nome, descreve(ef), ef]));
}
// Galhos: [id, nome, ramo, estrela de onde sai, lado (-1 esquerda, 1 direita), estrelas]
const GALHOS = [
  ["varzea", "Várzea", "campo", "lenda", -1, [
    ["Várzea molhada", { prod: 1.05 }], ["Banhado farto", { prod: 1.06 }], ["Aguapé de sombra", { cuia: 1.3 }], ["Lagoa mansa", { prod: 1.08 }],
    ["Junco e taquara", { porObra: 0.0003 }], ["Sanga cheia", { prod: 1.1 }], ["Mar de capim", { prod: 1.12 }]]],
  ["coxilhaAlta", "Coxilha Alta", "campo", "chuva", 1, [
    ["Cerro de pedra", { prod: 1.06 }], ["Pasto de inverno", { prod: 1.07 }], ["Vento de coxilha", { tradicao: 0.003 }], ["Cercado novo", { porObra: 0.0003 }],
    ["Gado de cria", { prod: 1.1 }], ["Rodeio de março", { prod: 1.12 }], ["Horizonte aberto", { nivelBonus: 0.001 }]]],
  ["rodeio", "Rodeio", "casco", "laco", -1, [
    ["Cavalo xucro", { clique: 1.1 }], ["Peão de rodeio", { clique: 1.1 }], ["Laço de tento", { cliquePct: 0.003 }], ["Esporas de prata", { clique: 1.15 }],
    ["Arreio bordado", { comboFrio: 0.9 }], ["Pelego macio", { clique: 1.15 }], ["Domador da fronteira", { cliquePct: 0.005 }]]],
  ["maneador", "Maneador", "casco", "calejado", 1, [
    ["Maneia curta", { clique: 1.1 }], ["Maneia longa", { clique: 1.1 }], ["Pealo certeiro", { cliquePct: 0.004 }], ["Nó de laçador", { comboSobe: 1.1 }],
    ["Braço de ferro", { clique: 1.2 }], ["Garrão firme", { comboFrio: 0.9 }], ["Pealo de mestre", { clique: 1.25 }]]],
  ["sapecada", "Sapecada", "pinhao", "mateada", -1, [
    ["Fogo de pinhão", { pinhaoDur: 1.08 }], ["Cinza quente", { pinhaoDur: 1.08 }], ["Chama baixa", { pinhaoIntervalo: 0.95 }], ["Sapecador", { pinhaoPremio: 1.1 }],
    ["Tição aceso", { pinhaoVisivel: 3 }], ["Fumaça cheirosa", { pinhaoDur: 1.1 }], ["Fogão de lenha", { pinhaoPremio: 1.25 }]]],
  ["serra", "Serra", "pinhao", "sereno", 1, [
    ["Serra de araucária", { pinhaoIntervalo: 0.95 }], ["Neblina de serra", { pinhaoVisivel: 3 }], ["Geada boa", { pinhaoDur: 1.1 }], ["Gralha azul", { pinhaoIntervalo: 0.95 }],
    ["Pinhão gordo", { pinhaoPremio: 1.15 }], ["Cume de araucária", { mateada: 2 }], ["Rei da serra", { pinhaoDur: 1.2 }]]],
  ["carreta", "Carreta", "querencia", "capataz", -1, [
    ["Boi de carreta", { ini: { vo: 25 } }], ["Eixo de timbó", { ini: { erval: 15 } }], ["Toldo de couro", { espora: 3 }], ["Carreteiro", { ini: { carijo: 15 } }],
    ["Roda de cedro", { ini: { soque: 10 } }], ["Estrada de terra", { mates: 2e9 }], ["Posta de muda", { ini: { bolicho: 15 } }]]],
  ["galpaoLonge", "Galpão de Longe", "querencia", "carijoHerd", 1, [
    ["Tranca de angico", { ausenteTaxa: 1.05, ausenteHoras: 80 }], ["Fogão aceso", { espora: 4 }], ["Cuia de reserva", { ini: { cuia: 60 } }], ["Capataz de confiança", { espora: 6 }],
    ["Lareira de inverno", { ini: { ctg: 5 } }], ["Paiol de reserva", { mates: 1e10 }], ["Herdeiro maior", { espora: 10 }]]],
  ["caderneta", "Caderneta Velha", "bolicho", "socio", -1, [
    ["Riscado a giz", { descontoMelhoria: 0.97 }], ["Fiado de mês", { desconto: 0.985 }], ["Troco miúdo", { venda: 0.03 }], ["Pechincha", { descontoMelhoria: 0.97 }],
    ["Conta em dia", { prod: 1.05 }], ["Prego de balcão", { desconto: 0.985 }], ["Livro-caixa", { prod: 1.08 }]]],
  ["armazem", "Armazém", "bolicho", "porteira", 1, [
    ["Saca de erva", { prod: 1.05 }], ["Barrica de cachaça", { desconto: 0.985 }], ["Queijo colonial", { descontoMelhoria: 0.97 }], ["Charque no gancho", { prod: 1.06 }],
    ["Vitrine nova", { venda: 0.03 }], ["Balcão de mármore", { desconto: 0.985 }], ["Armazém grande", { prod: 1.1 }]]],
  ["doceria", "Doceria", "galpao", "revoada", -1, [
    ["Colher de pau", { rapaduraNivel: 0.005 }], ["Fogão de lenha", { rapaduraVel: 0.95 }], ["Cana madura", { rapaduraExtra: 1 }], ["Ponto de fio", { rapaduraNivel: 0.005 }],
    ["Doce de abóbora", { rapaduraVel: 0.95 }], ["Goiabada cascão", { rapaduraNivel: 0.005 }], ["Doceira-chefe", { rapaduraExtra: 1 }]]],
  ["revoadaGalho", "Chimangos", "galpao", "alambique", 1, [
    ["Chimango manso", { chimangoVolta: 0.1 }], ["Pena de aviso", { chimangoVolta: 0.1 }], ["Poleiro baixo", { chimangoVolta: 0.1 }], ["Piado curto", { chimangoVolta: 0.2 }],
    ["Gavião de guarda", { chimangoVolta: 0.2 }], ["Ninho vazio", { chimangoVolta: 0.2 }], ["Senhor dos chimangos", { chimangoVolta: 0.3 }]]],
  ["alfa", "Alfa do Cruzeiro", "cruzeiro", "sulAbsoluto", -1, [
    ["Estrela Alfa", { clique: 1.1 }], ["Brilho do sul", { certeiraChance: 0.01 }], ["Alvo certeiro", { certeiraChance: 0.01 }], ["Pontaria fina", { certeiraMult: 0.5 }],
    ["Mão leve", { comboSobe: 1.05 }], ["Olho de lince", { certeiraChance: 0.02 }], ["Faísca do sul", { clique: 1.15 }]]],
  ["beta", "Beta do Cruzeiro", "cruzeiro", "relampago", 1, [
    ["Estrela Beta", { cliquePct: 0.002 }], ["Tiro de pampa", { certeiraMult: 0.5 }], ["Chama de cuia", { comboFrio: 0.9 }], ["Dedo de ouro", { clique: 1.15 }],
    ["Trovão de sul", { certeiraMult: 0.5 }], ["Rastro de cometa", { cliquePct: 0.003 }], ["Estrela Beta maior", { certeiraChance: 0.02 }]]],
];

const CUSTOS = [1, 2, 3, 5, 8, 13, 21, 34, 90, 250, 700, 1200, 2000, 3300, 5000, 8000, 13000, 21000, 34000, 55000, 90000, 150000];
const ESCALA_TARDIAS = 4; // as três últimas estrelas dos ramos antigos custam isto vezes a escala (evita a corrida de estrelas por volta da 12ª tropeada)
const ESCALA_NOVAS = 20; // as 150 estrelas novas custam isto vezes a escala acima
const ETERNAS = [{ id: "raiz", nome: "Herança do pampa", texto: "Produção +10%. Abre as sete constelações", custo: 1, requer: null, ramo: -1, ordem: 0, ef: { prod: 1.1 } }];
const SOBE_CUSTO = { cruzeiro: 3 }; // o Cruzeiro do Sul é um ramo de fim de jogo: começa na terceira casa da escala
RAMOS.forEach(([ramoId, ramoNome, , estrelas], ramo) => estrelas.forEach(([id, nome, texto, ef], ordem) =>
  ETERNAS.push({ id, nome, texto, ef, ramo, ordem, grupo: ramoNome, total: estrelas.length, custo: (CUSTOS[ordem + (SOBE_CUSTO[ramoId] || 0)] || CUSTOS[CUSTOS.length - 1] * 1.6 ** (ordem + (SOBE_CUSTO[ramoId] || 0) - CUSTOS.length + 1) | 0) * (ordem > 10 ? ESCALA_NOVAS : ordem > 7 ? ESCALA_TARDIAS : 1), requer: ordem ? estrelas[ordem - 1][0] : "raiz" })));
// os galhos saem de uma estrela do ramo e correm ao lado dele
GALHOS.forEach(([galhoId, galhoNome, ramoId, paiId, lado, estrelas]) => {
  const ramo = RAMOS.findIndex(r => r[0] === ramoId), pai = ETERNAS.find(u => u.id === paiId);
  const sobe = SOBE_CUSTO[ramoId] || 0;
  estrelas.forEach(([nome, ef], i) => ETERNAS.push({
    id: `${galhoId}-${i + 1}`, nome, texto: descreve(ef), ef, ramo, ordem: i, galho: galhoId, lado, paiOrdem: pai.ordem, grupo: galhoNome, total: estrelas.length,
    custo: (CUSTOS[pai.ordem + 1 + i + sobe] || 150000) * ESCALA_NOVAS, requer: i ? `${galhoId}-${i}` : paiId }));
});

// ---------- Desafios de tropeada (uma vida com regra; o prêmio fica para sempre) ----------
const DESAFIOS = [
  { id: "semclique", nome: "Mão de vó", texto: "Clicar na capivara não rende nada. Tu começa com 5 cuias.", meta: 1e6, premio: "Produção +10%", ef: { prod: 1.1 } },
  { id: "socuia", nome: "Só na cuia", texto: "A única construção à venda é a Cuia amiga.", meta: 1e5, premio: "Cuias rendem o dobro", ef: { cuia: 2 } },
  { id: "semmelhoria", nome: "Sem frescura", texto: "Nenhuma melhoria pode ser comprada.", meta: 1e7, premio: "Melhorias 10% mais baratas", ef: { descontoMelhoria: 0.9 } },
  { id: "inverno", nome: "Inverno brabo", texto: "Produção pela metade e nenhum pinhão dourado.", meta: 1e7, premio: "Pinhão aparece 10% mais", ef: { pinhaoIntervalo: 0.9 } },
  { id: "vidacara", nome: "Vida cara", texto: "Toda construção custa o triplo.", meta: 5e7, premio: "Construções 4% mais baratas", ef: { desconto: 0.96 } },
  { id: "ceunublado", nome: "Céu nublado", texto: "As estrelas da constelação não valem nesta vida, e tu começa do zero.", meta: 1e8, premio: "Clique +15% e produção +15%", ef: { clique: 1.15, prod: 1.15 } },
];

// ---------- Minijogos (cada um abre com 1 rapadura) ----------
const JOGOS = [
  { id: "mate", nome: "Cevar o mate", texto: "Tira a chaleira do fogo com a água no ponto.", premio: "Produção em dobro ou triplo por um tempo", espera: 180 },
  { id: "gineteada", nome: "Gineteada", texto: "Fica 10 segundos no lombo sem cair.", premio: "Até 20 minutos de produção", espera: 300 },
  { id: "tava", nome: "Jogo da tava", texto: "Aposta mates do jogo e joga o osso: sorte, culo ou nada.", premio: "Sorte paga o dobro da aposta", espera: 90 },
];

// ---------- Guarda-roupa ----------
const nConq = n => ({ como: `${n} conquistas`, ok: e => e.conquistas.length >= n });
const ROUPAS = {
  chapeu: [
    { id: "padrao", nome: "Aba larga", como: "De fábrica (vira gorro no Natal)", ok: () => true },
    { id: "nenhum", nome: "Sem chapéu", como: "De fábrica", ok: () => true },
    { id: "boina", nome: "Boina", como: "1.000 cliques", ok: e => e.cliques >= 1000 },
    { id: "palha", nome: "Chapéu de palha", ...nConq(15) },
    { id: "gorro", nome: "Gorro de Natal", como: "Pegar 3 presentes de Natal", ok: e => e.presentes >= 3 },
    { id: "coroa", nome: "Coroa do pampa", ...nConq(45) },
    { id: "couro", nome: "Chapéu de couro", como: "5 tropeadas", ok: e => e.tropeadas >= 5 },
    { id: "quepe", nome: "Quepe farroupilha", como: "Vencer 3 desafios", ok: e => e.feitos.length >= 3 },
    { id: "estrelado", nome: "Chapéu estrelado", como: "50 estrelas acesas", ok: e => e.eternas.length >= 50 },
  ],
  lenco: [
    { id: "vermelho", nome: "Vermelho", cor: "#c5332b", no: "#a3241e", como: "De fábrica", ok: () => true },
    { id: "branco", nome: "Branco", cor: "#f4f1e6", no: "#d8d2c0", ...nConq(10) },
    { id: "azul", nome: "Azul", cor: "#2f66b0", no: "#21497f", ...nConq(20) },
    { id: "verde", nome: "Verde", cor: "#2f8a4c", no: "#216336", como: "7 pinhões dourados", ok: e => e.pinhoes >= 7 },
    { id: "ouro", nome: "Dourado", cor: "#f2c230", no: "#c9941a", como: "Pegar o Boitatá", ok: e => e.boitatas >= 1 },
    { id: "preto", nome: "Preto", cor: "#2a2a2e", no: "#121214", como: "3 tropeadas", ok: e => e.tropeadas >= 3 },
    { id: "rosa", nome: "Rosa-de-pampa", cor: "#d9688a", no: "#b04668", ...nConq(60) },
    { id: "turquesa", nome: "Turquesa do Cruzeiro", cor: "#2aa7a0", no: "#1b7873", como: "30 estrelas acesas", ok: e => e.eternas.length >= 30 },
    { id: "laranja", nome: "Laranja de fogo", cor: "#e8822b", no: "#b45e16", como: "Colher 100 vezes na horta", ok: e => e.horta.colheitas >= 100 },
    { id: "roxo", nome: "Roxo de uva", cor: "#7a4aa8", no: "#573479", como: "7 dias seguidos de presente", ok: e => e.melhorSequencia >= 7 },
  ],
  bombacha: [
    { id: "verde", nome: "Verde-mata", cor: "#2f5d46", como: "De fábrica", ok: () => true },
    { id: "preta", nome: "Preta", cor: "#34302e", como: "1 milhão de mates", ok: e => e.totalSempre >= 1e6 },
    { id: "caqui", nome: "Cáqui", cor: "#a88a55", como: "100 construções", ok: e => Object.values(e.qtd).reduce((a, b) => a + b, 0) >= 100 || e.conquistas.includes("obras-0") },
    { id: "branca", nome: "Branca de festa", cor: "#e7e2d3", como: "Aguentar uma gineteada inteira", ok: e => e.ginetes >= 1 },
    { id: "azul", nome: "Azul-marinho", cor: "#2b3f6b", como: "Vencer 3 vezes na tava", ok: e => e.tavas >= 3 },
    { id: "vinho", nome: "Vinho", cor: "#722f3f", como: "Vencer um desafio", ok: e => e.feitos.length >= 1 },
    { id: "chumbo", nome: "Cinza-chumbo", cor: "#5a6068", como: "1 bilhão de mates na vida toda", ok: e => e.totalSempre >= 1e9 },
    { id: "terra", nome: "Marrom-terra", cor: "#6e4a2b", como: "10 tropeadas", ok: e => e.tropeadas >= 10 },
    { id: "creme", nome: "Creme de estância", cor: "#d8c9a0", como: "70 conquistas", ok: e => e.conquistas.length >= 70 },
  ],
};

// ---------- Causos com escolha ----------
// Resultado: [chance, texto, prêmio]. Prêmios: seg = segundos de produção; prod/clique = [vezes, segundos];
// rapadura = quantas; perde = fatia do saldo.
const historia = (texto, a, b) => ({ texto, opcoes: [a, b] });
const opcao = (rotulo, ...fins) => ({ rotulo, fins });
const certo = (texto, premio = {}) => [1, texto, premio];
const HISTORIAS = [
  historia("Um tropeiro encharcado pede pousada no galpão.",
    opcao("Dar pousada e um mate", [0.3, "De manhã ele deixou uma rapadura de presente.", { rapadura: 1 }], [0.7, "Ele pagou a pousada em serviço.", { seg: 600 }]),
    opcao("Indicar o bolicho", certo("Ele agradeceu e deixou uns trocados.", { seg: 90 }))),
  historia("A vó quer te ensinar a cevar do jeito dela.",
    opcao("Aprender com atenção", certo("Nunca o mate rendeu tanto.", { prod: [2, 60] })),
    opcao("Dizer que já sabe", [0.6, "Ela riu e cevou ela mesma.", { seg: 180 }], [0.4, "Ela te olhou torto. Nada feito.", {}])),
  historia("Um chimango muito educado propõe sociedade.",
    opcao("Aceitar", [0.5, "Por incrível que pareça, deu lucro!", { seg: 1200 }], [0.5, "Ele sumiu com parte dos mates.", { perde: 0.05 }]),
    opcao("Espantar o bicho", certo("Na fuga ele largou o que tinha no papo.", { seg: 120 }))),
  historia("Um cusco perdido apareceu na porteira.",
    opcao("Adotar", certo("Faceiro, ele anima a peonada toda.", { prod: [1.5, 150] })),
    opcao("Procurar o dono", certo("O dono ficou agradecido e pagou bem.", { seg: 480 }))),
  historia("Amanheceu uma geada de renguear cusco.",
    opcao("Acender o fogo de chão", certo("Mão quentinha, carinho caprichado.", { clique: [5, 60] })),
    opcao("Ficar no pelego", certo("Mate na cama também conta.", { seg: 240 }))),
  historia("O erval floresceu fora de época.",
    opcao("Colher agora", certo("Safra garantida.", { seg: 600 })),
    opcao("Esperar amadurecer", [0.5, "Valeu a espera: safra graúda.", { seg: 1500 }], [0.5, "Veio um vento e sobrou pouco.", { seg: 120 }])),
  historia("Te convidaram pra um fandango no CTG.",
    opcao("Ir dançar", certo("Voltou com a corda toda.", { prod: [3, 45] })),
    opcao("Ficar cevando", certo("Noite sossegada e chaleira cheia.", { seg: 360 }))),
  historia("A capivara está olhando comprido pro açude.",
    opcao("Liberar o banho", certo("Voltou descansada e produtiva.", { prod: [1.5, 180] })),
    opcao("Segurar no serviço", certo("Ela trabalhou, mas de cara fechada.", { seg: 300 }))),
  historia("Um gaiteiro toca um xote em troca de um mate.",
    opcao("Cevar no capricho", certo("A música pegou: o carinho sai no compasso.", { clique: [10, 30] })),
    opcao("Só escutar de longe", [0.5, "Ele tocou assim mesmo.", { seg: 200 }], [0.5, "Ele guardou a gaita e foi embora.", {}])),
  historia("Tu achou uma guaiaca velha atrás do galpão.",
    opcao("Abrir", [0.7, "Cheinha! Que baita sorte.", { seg: 720 }], [0.3, "Só tinha traça.", {}]),
    opcao("Entregar pro patrão", certo("Ele gostou da honestidade e liberou a folga da peonada.", { prod: [2, 60] }))),
  historia("O tacho de doce está quase no ponto.",
    opcao("Mexer com capricho", [0.25, "Saiu uma rapadura perfeita.", { rapadura: 1 }], [0.75, "Virou melado, mas vendeu bem.", { seg: 300 }]),
    opcao("Provar uma lasquinha", certo("Doce energia.", { seg: 180 }))),
];
HISTORIAS.push(
  historia("Um forasteiro oferece trocar tua chaleira por uma \"chaleira mágica\".",
    opcao("Topar a troca", [0.4, "Era mágica mesmo: a água ferve num instante.", { prod: [3, 90] }], [0.6, "Vazava por tudo. Pelo menos serviu de causo.", {}]),
    opcao("Recusar com educação", certo("Ele deixou um agrado pela conversa.", { seg: 200 }))),
  historia("O rio encheu e a tropa não passa.",
    opcao("Esperar baixar", certo("A espera rendeu muito mate.", { seg: 540 })),
    opcao("Cruzar a nado", [0.5, "Atravessou rindo e ainda ganhou tempo.", { prod: [2, 120] }], [0.5, "Molhou a erva toda.", { perde: 0.03 }])),
  historia("Uma vendedora de pinhão pede passagem no galpão.",
    opcao("Comprar um saco", certo("Pinhão cozido e quentinho: a peonada animou.", { prod: [1.5, 200] })),
    opcao("Oferecer um mate", certo("Ela contou onde tem pinhão dourado.", { seg: 300 }))),
  historia("Faltou luz no povoado e só tu tem fogo de chão.",
    opcao("Chamar a vizinhança", certo("Roda enorme e conversa boa. Todo mundo contribuiu.", { seg: 900 })),
    opcao("Cobrar a lenha", [0.5, "Rendeu uns trocados.", { seg: 400 }], [0.5, "Ninguém apareceu mais.", {}])),
  historia("Um violeiro desafia a capivara pra um repente.",
    opcao("Aceitar o desafio", [0.5, "A capivara ganhou no improviso!", { clique: [8, 45] }], [0.5, "Foi empate, e todo mundo gostou.", { seg: 150 }]),
    opcao("Só ouvir", certo("Versos lindos, mate gostoso.", { seg: 260 }))),
  historia("Apareceu um ovo estranho no galpão.",
    opcao("Chocar com carinho", [0.3, "Nasceu um chimango filhote bem comportado!", { rapadura: 1 }], [0.7, "Era um ovo de quero-quero. Fez barulho a noite toda.", { seg: 360 }]),
    opcao("Devolver pro ninho", certo("A natureza agradece.", { seg: 200 }))),
);
const CAUSOS_NATAL = [
  "Noite quente de dezembro: mate de tereré também vale.",
  "A capivara jura que viu o Papai Noel passar de carreta.",
  "Araucária enfeitada: nunca o galpão esteve tão lindo.",
];

// ---------- Conquistas (cada uma dá +4% de tradição) ----------
const CONQUISTAS = [];
const conq = (id, nome, texto, ok) => CONQUISTAS.push({ id, nome, texto, ok });
for (const c of CONSTRUCOES) {
  [[1, "estreia"], [50, "cinquentena"], [100, "centena"]].forEach(([n, selo]) =>
    conq(`${c.id}-${n}`, `${c.nome}: ${selo}`, `Tenha ${n} de ${c.nome}`, e => e.qtd[c.id] >= n));
}
[[1, "Primeiro mate"], [1e3, "Roda de mate"], [1e6, "Um milhão de cuias"], [1e9, "Rio Uruguai de mate"],
  [1e12, "Lagoa dos Patos cheia"], [1e15, "Oceano de erva"]].forEach(([n, nome], i) =>
  conq("total-" + i, nome, `Ceve ${n.toLocaleString("pt-BR")} mates numa vida`, e => e.totalVida >= n));
[[10, "Fervendo a chaleira"], [1e3, "Água que não acaba"], [1e5, "Cevador profissional"], [1e7, "Indústria do amargo"],
  [1e9, "Maré verde"]].forEach(([n, nome], i) =>
  conq("cps-" + i, nome, `Produza ${n.toLocaleString("pt-BR")} por segundo`, e => e.cpsMax >= n));
[[1, "Mão na terra"], [25, "Horta farta"], [250, "Dona do roçado"]].forEach(([n, nome], i) =>
  conq("horta-" + i, nome, `Faça ${n} colheita(s) na horta`, e => e.horta.colheitas >= n));
conq("flor-0", "Flor-de-ouro", "Veja nascer uma flor-de-ouro", e => e.horta.flores >= 1);
[[3, "Três dias seguidos"], [7, "Semana inteira"], [30, "Freguês do mês"]].forEach(([n, nome], i) =>
  conq("diario-" + i, nome, `Pegue o presente do dia ${n} dias seguidos`, e => e.melhorSequencia >= n));
[[100, "Carinho na capivara"], [1000, "Cafuné sem fim"], [5000, "Capivara mimada"], [25000, "Cafuné de estância"], [100000, "Capivara que já viu de tudo"]].forEach(([n, nome], i) =>
  conq("cliques-" + i, nome, `Clique ${n} vezes`, e => e.cliques >= n));
[[1, "Tiro certeiro"], [50, "Mão de ouro"], [500, "Mira de lenda"]].forEach(([n, nome], i) =>
  conq("certeira-" + i, nome, `Acerte ${n} cevada(s) certeira(s)`, e => e.certeiras >= n));
[[1, "Pinhão de ouro"], [7, "Sapecador"], [27, "Dono do pinheiral"]].forEach(([n, nome], i) =>
  conq("pinhao-" + i, nome, `Pegue ${n} pinhões dourados`, e => e.pinhoes >= n));
[[1, "Xô, chimango!"], [20, "Terror dos chimangos"]].forEach(([n, nome], i) =>
  conq("chimango-" + i, nome, `Espante ${n} chimangos`, e => e.chimangos >= n));
[[1, "Pé na estrada"], [3, "Tropeiro velho"]].forEach(([n, nome], i) =>
  conq("tropeada-" + i, nome, `Faça ${n} tropeada(s)`, e => e.tropeadas >= n));
[[100, "Povoado"], [500, "Metrópole campeira"]].forEach(([n, nome], i) =>
  conq("obras-" + i, nome, `Tenha ${n} construções`, e => Object.values(e.qtd).reduce((a, b) => a + b, 0) >= n));
conq("estrela-1", "Primeira estrela", "Compre 1 estrela da constelação", e => e.eternas.length >= 1);
conq("estrela-2", "Céu pintado", "Compre 25 estrelas", e => e.eternas.length >= 25);
conq("rapadura", "Doce conquista", "Suba uma construção com rapadura", e => Object.values(e.niveis).some(n => n > 0));

[["boitata-0", "Fogo que corre", "Pegue o Boitatá", "boitatas", 1], ["boitata-1", "Amigo do Boitatá", "Pegue o Boitatá 10 vezes", "boitatas", 10],
  ["presente-0", "Boas festas", "Pegue um presente de Natal", "presentes", 1], ["presente-1", "Saco cheio", "Pegue 15 presentes de Natal", "presentes", 15],
  ["ceva-0", "Água no ponto certo", "Acerte a água ao cevar o mate", "cevadas", 1], ["ginete-0", "Ginete de respeito", "Aguente uma gineteada inteira", "ginetes", 1],
  ["tava-0", "Mão boa na tava", "Vença 5 vezes no jogo da tava", "tavas", 5], ["causo-0", "Contador de causos", "Resolva 10 causos", "causosVistos", 10]]
  .forEach(([id, nome, texto, campo, n]) => conq(id, nome, texto, e => e[campo] >= n));
conq("desafio-0", "Metido a brabo", "Vença um desafio", e => e.feitos.length >= 1);
conq("desafio-1", "Não tem tempo ruim", "Vença todos os desafios", e => e.feitos.length >= DESAFIOS.length);

// Fase 2: mais metas, do começo ao fim do jogo
[[1e18, "Rio da Prata de mate"], [1e21, "Via Láctea de erva"], [1e24, "Universo cevado"]].forEach(([n, nome], i) =>
  conq("total-" + (6 + i), nome, `Ceve ${n.toLocaleString("pt-BR")} mates numa vida`, e => e.totalVida >= n));
[[1e11, "Cachoeira de erva"], [1e13, "Furacão do pampa"], [1e15, "Tempestade verde"]].forEach(([n, nome], i) =>
  conq("cps-" + (5 + i), nome, `Produza ${n.toLocaleString("pt-BR")} por segundo`, e => e.cpsMax >= n));
[[250000, "Cafuné de ferro"], [1000000, "Milionário do cafuné"]].forEach(([n, nome], i) =>
  conq("cliques-" + (5 + i), nome, `Clique ${n.toLocaleString("pt-BR")} vezes`, e => e.cliques >= n));
[[2500, "Mira de águia"], [10000, "Cevada que nunca erra"]].forEach(([n, nome], i) =>
  conq("certeira-" + (3 + i), nome, `Acerte ${n.toLocaleString("pt-BR")} cevadas certeiras`, e => e.certeiras >= n));
[[77, "Pinhal do tropeiro"], [150, "Lenda do pinhão"]].forEach(([n, nome], i) =>
  conq("pinhao-" + (3 + i), nome, `Pegue ${n} pinhões dourados`, e => e.pinhoes >= n));
conq("chimango-2", "Espantalho oficial", "Espante 100 chimangos", e => e.chimangos >= 100);
[[5, "Tropeiro de estrada"], [10, "Capataz da tropa"], [25, "Tropeada sem fim"]].forEach(([n, nome], i) =>
  conq("tropeada-" + (2 + i), nome, `Faça ${n} tropeadas`, e => e.tropeadas >= n));
[[100, "Nível 100 de tropeada"], [500, "Nível 500 de tropeada"], [1500, "Nível 1.500 de tropeada"]].forEach(([n, nome], i) =>
  conq("nivel-" + i, nome, `Chegue ao nível ${n.toLocaleString("pt-BR")} de tropeada`, e => e.nivel >= n));
conq("horta-3", "Roçado sem fim", "Faça 1.000 colheitas na horta", e => e.horta.colheitas >= 1000);
conq("flor-1", "Jardim de ouro", "Veja nascer 10 flores-de-ouro", e => e.horta.flores >= 10);
[[50, "Meio céu aceso"], [75, "Céu quase todo"]].forEach(([n, nome], i) =>
  conq("estrela-" + (3 + i), nome, `Compre ${n} estrelas`, e => e.eternas.length >= n));
[[125, "Via Láctea"], [200, "Céu de gala"]].forEach(([n, nome], i) =>
  conq("estrela-" + (6 + i), nome, `Compre ${n} estrelas`, e => e.eternas.length >= n));
conq("estrela-5", "Céu completo", "Acenda todas as estrelas", e => e.eternas.length >= ETERNAS.length);
conq("desafio-2", "Rei dos desafios", "Vença três desafios", e => e.feitos.length >= 3);
[[1000, "Cidade campeira"], [2000, "Capital do mate"]].forEach(([n, nome], i) =>
  conq("obras-" + (2 + i), nome, `Tenha ${n.toLocaleString("pt-BR")} construções`, e => Object.values(e.qtd).reduce((a, b) => a + b, 0) >= n));
conq("boitata-2", "Compadre do fogo", "Pegue o Boitatá 25 vezes", e => e.boitatas >= 25);
conq("causo-1", "Mestre dos causos", "Resolva 25 causos", e => e.causosVistos >= 25);
conq("causo-2", "Biblioteca de causos", "Resolva 50 causos", e => e.causosVistos >= 50);
[[60, "Dois meses de freguesia"], [100, "Cem dias de mate"]].forEach(([n, nome], i) =>
  conq("diario-" + (3 + i), nome, `Pegue o presente do dia ${n} dias seguidos`, e => e.melhorSequencia >= n));
conq("ceva-1", "Ponto de ouro", "Acerte a água ao cevar o mate 25 vezes", e => e.cevadas >= 25);
conq("ginete-1", "Domador de potro xucro", "Aguente 10 gineteadas", e => e.ginetes >= 10);
conq("tava-1", "Rei da tava", "Vença 25 vezes na tava", e => e.tavas >= 25);
conq("rapadura-1", "Doceiro de mão cheia", "Some 50 níveis de rapadura", e => Object.values(e.niveis).reduce((a, b) => a + b, 0) >= 50);
conq("roupa-0", "Guarda-roupa cheio", "Libere 20 peças de roupa", e => e.guardadas.length >= 20);

// ---------- Causos do rodapé ----------
const CAUSOS = [
  [0, "Capivara recém-chegada pede uma cuia emprestada."],
  [0, "Meteorologia: frio de renguear cusco. Bom pra um mate."],
  [100, "Vizinhança sente cheiro de erva nova no ar."],
  [100, "Capivara jura que não dorme: só descansa os olhos."],
  [5000, "Bah! A roda de mate já dá a volta no galpão."],
  [1e5, "Chimangos rondam o galpão de olho na produção."],
  [1e6, "Rádio da campanha: \"nunca se viu tanto mate, tchê\"."],
  [1e8, "Prefeitura decreta que toda praça terá água quente."],
  [1e10, "Cientistas confirmam: a capivara é tri tranquila."],
  [1e12, "Astronautas avistam uma cuia gigante no Rio Grande do Sul."],
  [1e14, "A Fifa pensa em trocar a bola por uma cuia. O Brasil já vota a favor."],
  [1e16, "Navios de erva fazem fila no porto, e a capivara conta cada um."],
  [1e18, "Cientistas medem o mate em anos-luz. A capivara acha exagero."],
  [1e20, "Lenda diz que o Boitatá toma mate no portal de madrugada."],
  [1e22, "Até as estrelas do Cruzeiro pedem uma cuia."],
];

if (typeof module !== "undefined") module.exports = { ESTACOES, CLIMAS, PLANTAS, AJUSTES, CONSTRUCOES, MELHORIAS, RAMOS, ETERNAS, CONQUISTAS, CAUSOS, CAUSOS_NATAL, HISTORIAS, DESAFIOS, JOGOS, ROUPAS };
