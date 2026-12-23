"use strict";
// Paisagem animada do pampa em canvas: céu com dia e noite, bichos e as construções compradas.
const Paisagem = (() => {
  const tela = document.getElementById("paisagem"), ctx = tela.getContext("2d");
  const chao = document.createElement("canvas"), gChao = chao.getContext("2d");
  let g = gChao; // onde o chão é desenhado: direto na tela de dia, na camada à parte à noite
  let W = 0, H = 0, escala = 1, qtd = {}, animar = true, t = 0, anterior = 0, natal = false;
  // Quanto de cada tempo está valendo agora (0 a 1); muda devagar para o céu não piscar na troca
  const K = { sol: 0, tempo: 0, garoa: 0, neblina: 0, minuano: 0, geada: 0 };
  let climaAlvo = "tempo";
  const semMovimento = matchMedia("(prefers-reduced-motion: reduce)");
  const sorte = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  // Céu ao longo do ciclo: [fase, topo, meio, horizonte, escuridão]
  const CEU = [
    [0.00, "#5fa8e0", "#9fd0ee", "#e6f4f6", 0],
    [0.34, "#4d8fcf", "#a8cfe6", "#fbe9b8", 0],
    [0.46, "#32507c", "#c96f5a", "#f6c25f", 0.12],
    [0.56, "#1b2550", "#4a3a6e", "#b4606a", 0.34],
    [0.64, "#070d24", "#0f1a3d", "#22335c", 0.52],
    [0.84, "#070d24", "#101b40", "#2b3a63", 0.52],
    [0.92, "#2e4378", "#c47f86", "#ffc98a", 0.22],
    [1.00, "#5fa8e0", "#9fd0ee", "#e6f4f6", 0],
  ];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mistura = (a, b, k) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join()})`; };
  function ceuNa(fase) {
    const i = CEU.findIndex(c => c[0] > fase), a = CEU[i - 1], b = CEU[i], k = (fase - a[0]) / (b[0] - a[0]);
    return { cores: [1, 2, 3].map(j => mistura(a[j], b[j], k)), escuro: a[4] + (b[4] - a[4]) * k };
  }

  function forma(c, pontos, cor) {
    c.fillStyle = cor; c.beginPath();
    pontos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath(); c.fill();
  }
  const oval = (c, x, y, rx, ry, cor, giro = 0) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, rx, ry, giro, 0, 7); c.fill(); };
  const caixa = (c, x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(x, y, w, h); };
  const traco = (c, x1, y1, x2, y2, cor, esp) => { c.strokeStyle = cor; c.lineWidth = esp; c.lineCap = "round"; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };

  function coxilha(c, base, amp, fase, cor) {
    c.fillStyle = cor; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, base + Math.sin(x / W * 5 + fase) * amp + Math.sin(x / W * 11 + fase * 2) * amp * 0.35);
    c.lineTo(W, H); c.fill();
  }
  // Desenha algo em coordenadas próprias, com os pés em (x, y)
  function em(x, y, s, desenho, espelha) {
    g.save(); g.translate(x, y); g.scale(s * (espelha ? -1 : 1), s); desenho(); g.restore();
  }

  function araucaria() {
    traco(g, 0, 0, 0, -74, "#4b2f1c", 6);
    for (const [y, l] of [[-72, 30], [-62, 24], [-52, 16]]) {
      traco(g, 0, y + 8, -l, y - 4, "#3b2a17", 3); traco(g, 0, y + 8, l, y - 4, "#3b2a17", 3);
      oval(g, -l, y - 7, 11, 6, "#1f5233"); oval(g, l, y - 7, 11, 6, "#1f5233");
    }
    oval(g, 0, -80, 18, 8, "#256b3f");
  }
  // Araucária de Natal: luzinhas, estrela e presentes no pé
  function enfeites(n) {
    const cores = ["#ff4d4d", "#ffd23a", "#4dd2ff", "#ff8ad8"];
    [[-41, -79], [-22, -71], [0, -66], [22, -71], [41, -79], [-33, -69], [33, -69], [-24, -57], [0, -52], [24, -57]].forEach(([x, y], i) => {
      const acesa = Math.sin(t * 3 + i * 2 + n) > -0.2;
      if (acesa) oval(g, x, y, 5.5, 5.5, "rgba(255,240,170,.35)");
      oval(g, x, y, 2.8, 2.8, cores[(i + n) % 4]);
    });
    forma(g, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? 4 : 10; return [Math.cos(a) * d, -94 + Math.sin(a) * d]; }), "#ffe066");
    for (const [x, w, cor] of [[-20, 13, "#c5332b"], [8, 11, "#2f66b0"]]) { caixa(g, x, -w, w, w, cor); caixa(g, x + w / 2 - 1.5, -w, 3, w, "#f2c230"); }
  }
  function cavalo(passo, cor, cavaleiro) {
    const perna = (x, fase) => {
      const a = Math.sin(passo + fase) * 0.42, jx = x + Math.sin(a) * 11, jy = -26 + Math.cos(a) * 11;
      traco(g, x, -28, jx, jy, cor, 5); traco(g, jx, jy, jx + Math.sin(a * 0.6 - 0.1) * 13, -2, cor, 3.5);
      oval(g, jx + Math.sin(a * 0.6 - 0.1) * 13, -1, 3.2, 2, "#1d140e");
    };
    perna(-18, 0); perna(16, Math.PI * 1.5);
    traco(g, -24, -36, -36, -18 + Math.sin(passo * 0.7) * 3, "#241811", 6);
    oval(g, -2, -36, 27, 14, cor);
    forma(g, [[14, -46], [30, -68], [40, -62], [26, -32]], cor);
    oval(g, 39, -61, 11, 6, cor, 0.55);
    forma(g, [[31, -68], [33, -77], [37, -68]], cor);
    traco(g, 15, -47, 30, -69, "#241811", 6);
    oval(g, 42, -62, 1.6, 1.6, "#120c08");
    perna(-12, Math.PI); perna(21, Math.PI / 2);
    if (cavaleiro) {
      const sobe = Math.abs(Math.sin(passo)) * 1.5;
      caixa(g, -12, -52 - sobe, 20, 6, "#8a5a2b");
      traco(g, -1, -50 - sobe, 8, -30, "#2f5d46", 6); traco(g, 8, -30, 8, -20, "#241811", 5);
      forma(g, [[-10, -50 - sobe], [-6, -72 - sobe], [6, -72 - sobe], [10, -50 - sobe]], "#b92d25");
      oval(g, 0, -79 - sobe, 6.5, 7, "#c98f68");
      oval(g, 0, -84 - sobe, 13, 3, "#241c18"); caixa(g, -6, -91 - sobe, 12, 7, "#241c18");
      traco(g, 5, -66 - sobe, 20, -56, "#f6f3ea", 4);
    }
  }
  function boi(pasta) {
    for (const x of [-16, -8, 10, 18]) traco(g, x, -20, x, -1, "#5d3b22", 4);
    oval(g, 0, -26, 24, 13, "#8a5a36"); oval(g, -6, -28, 10, 7, "#efe6d6");
    const hy = -28 + pasta * 18;
    oval(g, 27, hy, 9, 8, "#8a5a36"); oval(g, 33, hy + 3, 5, 4, "#e8cfae");
    traco(g, 23, hy - 7, 20, hy - 14, "#eee3c8", 2.5); traco(g, 30, hy - 7, 34, hy - 13, "#eee3c8", 2.5);
    traco(g, -23, -30, -28, -12, "#5d3b22", 2);
  }
  function casa(l, a, parede, telhado, porta = "#4a2c1a") {
    caixa(g, -l / 2, -a, l, a, parede);
    forma(g, [[-l / 2 - 7, -a], [0, -a - l * 0.32], [l / 2 + 7, -a]], telhado);
    caixa(g, -7, -20, 14, 20, porta);
    for (const x of [-l * 0.32, l * 0.32]) { caixa(g, x - 6, -a + 8, 12, 11, "#2d4a63"); traco(g, x, -a + 8, x, -a + 19, parede, 1.5); }
  }
  function fumaca(x, y, semente) {
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.22 + i / 4 + semente) % 1;
      g.globalAlpha = (1 - k) * 0.45;
      oval(g, x + Math.sin(k * 5 + i) * 6 + k * 14, y - k * 46, 4 + k * 9, 4 + k * 8, "#eef1f2");
    }
    g.globalAlpha = 1;
  }
  function fogueira() {
    traco(g, -14, -2, 14, -9, "#4b2f1c", 6); traco(g, 14, -2, -14, -9, "#4b2f1c", 6);
    for (const [dx, a, cor] of [[-6, 24, "#f2621f"], [6, 20, "#f2621f"], [0, 30, "#ffb320"], [0, 16, "#fff0a0"]]) {
      const h = a + Math.sin(t * 9 + dx + a) * 4;
      forma(g, [[dx - 7, -8], [dx + Math.sin(t * 6 + a) * 3, -8 - h], [dx + 7, -8]], cor);
    }
  }
  function carreta(passo) {
    em(0, 0, 1, () => {});
    g.save(); g.translate(58, 0); boi(0.1); g.restore();
    traco(g, 14, -20, 40, -24, "#4b2f1c", 3);
    caixa(g, -34, -28, 50, 14, "#8a5a2b");
    g.fillStyle = "#e9e0c8"; g.beginPath(); g.ellipse(-9, -28, 25, 24, 0, Math.PI, 0); g.fill();
    for (const x of [-22, 4]) {
      g.strokeStyle = "#3a2313"; g.lineWidth = 4; g.beginPath(); g.arc(x, -10, 11, 0, 7); g.stroke();
      for (let i = 0; i < 4; i++) { const a = passo / 3 + i * Math.PI / 4; traco(g, x - Math.cos(a) * 10, -10 - Math.sin(a) * 10, x + Math.cos(a) * 10, -10 + Math.sin(a) * 10, "#3a2313", 2); }
    }
  }
  function catavento() {
    traco(g, -16, 0, 0, -96, "#8d949a", 4); traco(g, 16, 0, 0, -96, "#8d949a", 4); traco(g, -10, -36, 10, -36, "#8d949a", 3);
    for (let i = 0; i < 8; i++) {
      const a = t * 1.8 + i * Math.PI / 4;
      forma(g, [[0, -96], [Math.cos(a - 0.14) * 28, -96 + Math.sin(a - 0.14) * 28], [Math.cos(a + 0.14) * 28, -96 + Math.sin(a + 0.14) * 28]], "#dfe4e8");
    }
    oval(g, 0, -96, 4, 4, "#b92d25");
  }
  function vo() {
    caixa(g, -9, -14, 20, 4, "#5d3b22"); traco(g, -7, -12, -7, 0, "#5d3b22", 3); traco(g, 9, -12, 9, 0, "#5d3b22", 3);
    forma(g, [[-10, -14], [-4, -36], [8, -36], [16, -2], [4, -2], [2, -14]], "#7a4a8c");
    oval(g, 2, -43, 7, 8, "#d9a57c"); oval(g, 0, -48, 8, 6, "#e8e8e8"); oval(g, -6, -50, 4, 4, "#e8e8e8");
    traco(g, 4, -30, 15, -26, "#d9a57c", 3); oval(g, 17, -28, 4, 5, "#6f7f2e"); traco(g, 18, -32, 21, -38, "#dfe4e8", 1.5);
  }

  function construcoes(s) {
    const n = id => qtd[id] || 0, y = k => H * k;
    for (let i = 0; i < Math.min(n("erval"), 16); i++) {
      const x = W * (i < 8 ? 0.02 + i * 0.033 : 0.72 + (i - 8) * 0.035), yy = y(0.715) + (i % 2) * 9;
      em(x, yy, s, () => { oval(g, 0, -8, 11, 10, "#2c6b35"); oval(g, -3, -11, 6, 5, "#4c9446"); });
    }
    if (n("estancia")) em(W * 0.86, y(0.665), s, () => casa(92, 44, "#f4efe2", "#a63a2c"));
    if (n("ctg")) em(W * 0.13, y(0.668), s, () => {
      casa(78, 38, "#c99a5b", "#5d3b22");
      traco(g, 44, 0, 44, -78, "#777", 2.5);
      ["#2f7d46", "#c5332b", "#f2c230"].forEach((c, i) => caixa(g, 45, -78 + i * 6 + Math.sin(t * 3) * 1.5, 24, 6, c));
    });
    if (n("carijo")) { em(W * 0.25, y(0.69), s, () => casa(46, 26, "#a5794a", "#c9a24a")); fumaca(W * 0.25, y(0.69) - 44 * s, 0.1); }
    if (n("bolicho")) em(W * 0.75, y(0.70), s, () => { casa(54, 32, "#3f8f86", "#d9c48a"); caixa(g, -18, -44, 36, 10, "#f2c230"); caixa(g, -13, -41, 26, 3, "#4a2c1a"); });
    if (n("soque")) em(W * 0.94, y(0.735), s, () => {
      casa(42, 30, "#8a5a2b", "#46403a");
      g.strokeStyle = "#3a2313"; g.lineWidth = 3; g.beginPath(); g.arc(-27, -14, 14, 0, 7); g.stroke();
      for (let i = 0; i < 4; i++) { const a = t + i * Math.PI / 4; traco(g, -27 - Math.cos(a) * 14, -14 - Math.sin(a) * 14, -27 + Math.cos(a) * 14, -14 + Math.sin(a) * 14, "#3a2313", 2); }
    });
    if (n("minuano")) em(W * 0.055, y(0.72), s, catavento);
    if (n("vo")) em(W * 0.17, y(0.85), s * 1.15, vo);
    if (n("fogo")) { em(W * 0.84, y(0.865), s * 1.2, fogueira); fumaca(W * 0.84, y(0.865) - 36 * s, 0.6); }
    if (n("cuia")) for (let i = 0; i < Math.min(Math.ceil(n("cuia") / 10), 5); i++) {
      em(W * (0.04 + i * 0.028), y(0.89) + (i % 2) * 6, s, () => { oval(g, 0, -8, 7, 8, "#6f7f2e"); oval(g, 0, -15, 7, 2.5, "#dfe4e8"); traco(g, 1, -15, 8, -25, "#dfe4e8", 1.8); });
    }
  }

  function desenhar() {
    if (!W) return;
    const fase = (t / 220 + 0.36) % 1, ceu = ceuNa(fase), s = Math.max(0.6, Math.min(1.15, W / 700));
    const grad = ctx.createLinearGradient(0, 0, 0, H * 0.68);
    ceu.cores.forEach((c, i) => grad.addColorStop(i / 2, c));
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

    if (ceu.escuro > 0.3) for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = (ceu.escuro - 0.3) * 4 * (0.45 + 0.4 * Math.sin(t * 2 + i));
      oval(ctx, sorte(i) * W, sorte(i + 99) * H * 0.55, 1.3, 1.3, "#fff");
    }
    ctx.globalAlpha = 1;
    // sol de dia, lua de noite
    const dia = fase < 0.56 || fase > 0.9, k = dia ? ((fase + 0.1) % 1) / 0.66 : (fase - 0.56) / 0.34;
    const ax = W * (0.06 + 0.88 * k), ay = H * (0.62 - Math.sin(k * Math.PI) * 0.34);
    oval(ctx, ax, ay, 58 * s, 58 * s, dia ? "rgba(255,231,154,.28)" : "rgba(220,230,255,.12)");
    oval(ctx, ax, ay, 30 * s, 30 * s, dia ? "#ffe79a" : "#eef1ff");
    if (!dia) oval(ctx, ax + 11 * s, ay - 7 * s, 25 * s, 25 * s, ceu.cores[1]);

    for (let i = 0; i < 5; i++) {
      const x = ((sorte(i + 3) * W + t * (5 + i * 2)) % (W + 220)) - 110, y = H * (0.08 + sorte(i + 7) * 0.32), e = s * (0.7 + sorte(i) * 0.7);
      ctx.globalAlpha = Math.min(0.95, 0.75 - ceu.escuro + (K.garoa + K.neblina) * 0.2);
      for (const [dx, dy, r] of [[0, 0, 24], [26, -10, 28], [54, 0, 22], [28, 6, 30]]) oval(ctx, x + dx * e, y + dy * e, r * e, r * 0.62 * e, "#fff");
    }
    ctx.globalAlpha = 1;

    // bando de aves batendo asa
    for (let b = 0; b < 2; b++) {
      const vel = b ? -34 : 48, x0 = (((t * vel + b * 500) % (W + 300)) + W + 300) % (W + 300) - 150;
      for (let i = 0; i < (b ? 4 : 7); i++) {
        const lado = i % 2 ? 1 : -1, fila = Math.ceil(i / 2);
        const x = x0 - Math.sign(vel) * fila * 20, y = H * (b ? 0.3 : 0.46) + lado * fila * 9 + Math.sin(t + i) * 4;
        const asa = Math.sin(t * 9 + i) * 6 * s;
        traco(ctx, x - 9 * s, y - asa, x, y, "#1d2230", 2.2); traco(ctx, x, y, x + 9 * s, y - asa, "#1d2230", 2.2);
      }
    }

    // chão e tudo que pisa nele, para escurecer junto à noite
    // de dia o chão vai direto para a tela (sem camada extra nem cópia); à noite precisa da camada para escurecer
    const aPart = ceu.escuro > 0.01;
    g = aPart ? gChao : ctx;
    if (aPart) g.clearRect(0, 0, W, H);
    coxilha(g, H * 0.61, H * 0.022, 1, "#7ba88a");
    coxilha(g, H * 0.665, H * 0.018, 3.2, "#5b9446");
    [[0.20, 0.66], [0.31, 0.655], [0.69, 0.66], [0.96, 0.665]].forEach(([x, k2], i) => em(W * x, H * k2, s * 0.9, () => { araucaria(); if (natal) enfeites(i); }));
    construcoes(s);
    // gado pastando
    for (const [x, y, d] of [[0.64, 0.70, 0], [0.34, 0.715, 2.4]]) em(W * x, H * y, s * 0.72, () => boi(Math.max(0, Math.sin(t * 0.5 + d))), d > 0);
    // cavalos: um com peão indo, outro voltando solto
    const anda = (vel, ini) => (((t * vel + ini) % (W + 260)) + W + 260) % (W + 260) - 130;
    em(anda(26, W * 0.15), H * 0.752, s * 0.95, () => cavalo(t * 5.2, "#7a4322", true));
    em(anda(-18, W * 0.8), H * 0.722, s * 0.72, () => cavalo(t * 4, "#d8c3a0", false), true);
    if (qtd.carreta) em(anda(9, W * 0.55), H * 0.79, s * 0.9, () => carreta(t * 3));
    coxilha(g, H * 0.825, H * 0.012, 5, "#3f7a3a");
    for (let i = 0; i < 46; i++) {
      const x = sorte(i + 20) * W, y = H * (0.84 + sorte(i + 41) * 0.15), v = Math.sin(t * 1.7 + x * 0.03) * 3 - K.minuano * (7 + Math.sin(t * 3 + i) * 2);
      for (const d of [-4, 0, 4]) traco(g, x + d, y, x + d * 1.5 + v, y - 9, "#5f9c46", 1.6);
      if (i % 5 === 0) oval(g, x + 8, y - 4, 2.4, 2.4, i % 10 ? "#ffe05c" : "#fff");
    }
    // quero-quero ciscando
    em(anda(14, W * 0.3), H * 0.905, s, () => {
      traco(g, -2, -8, -4, 0, "#c5332b", 1.5); traco(g, 3, -8, 3 + Math.sin(t * 8) * 3, 0, "#c5332b", 1.5);
      oval(g, 0, -13, 11, 7, "#8d8a83"); oval(g, 9, -19, 5, 5, "#e9e6de"); traco(g, 13, -19, 18, -18, "#c5332b", 2); traco(g, 8, -23, 2, -28, "#222", 1.4);
    });
    if (aPart) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = `rgba(8,14,46,${ceu.escuro})`; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "source-over";
      ctx.drawImage(chao, 0, 0, W, H);
    }

    if (ceu.escuro > 0.3) for (let i = 0; i < 16; i++) { // vaga-lumes
      const x = sorte(i + 60) * W + Math.sin(t * 0.7 + i) * 22, y = H * (0.68 + sorte(i + 80) * 0.26) + Math.cos(t * 0.9 + i) * 14;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i * 2);
      oval(ctx, x, y, 6, 6, "rgba(215,255,120,.3)"); oval(ctx, x, y, 2, 2, "#e8ff8a");
    }
    ctx.globalAlpha = 1;
    if (qtd.chaleira) { // chaleira do tempo flutuando
      const x = W * 0.87, y = H * 0.4 + Math.sin(t) * 9;
      oval(ctx, x, y, 42 * s, 42 * s, "rgba(150,220,255,.18)");
      oval(ctx, x, y, 21 * s, 18 * s, "#b9c4cc"); traco(ctx, x + 17 * s, y, x + 34 * s, y - 14 * s, "#b9c4cc", 5 * s);
      ctx.strokeStyle = "#5d6a73"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y - 16 * s, 14 * s, Math.PI, 0); ctx.stroke();
      for (let i = 0; i < 5; i++) oval(ctx, x + Math.cos(t * 2 + i * 1.26) * 34 * s, y + Math.sin(t * 2 + i * 1.26) * 12 * s, 2.5, 2.5, "#fff6a8");
    }
    tempoDoPampa(ceu, s, dia, ax, ay);
  }

  // O tempo do dia: cada um é uma camada por cima de tudo, com a força que ele tem agora
  function tempoDoPampa(ceu, s, dia, ax, ay) {
    const dia1 = 1 - ceu.escuro;
    if (K.sol > 0.01 && dia1 > 0.05) {
      const brilho = K.sol * dia1;
      const gl = ctx.createRadialGradient(ax, ay, 0, ax, ay, Math.max(W, H) * 0.75);
      gl.addColorStop(0, `rgba(255,243,176,${0.45 * brilho})`); gl.addColorStop(1, "rgba(255,243,176,0)");
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(255,190,80,${0.07 * brilho})`; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(255,246,196,${0.07 * brilho})`;
      for (let i = 0; i < 12; i++) {
        const a = i * 0.52 + t * 0.04, L = Math.max(W, H);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + Math.cos(a) * L, ay + Math.sin(a) * L); ctx.lineTo(ax + Math.cos(a + 0.09) * L, ay + Math.sin(a + 0.09) * L); ctx.fill();
      }
    }
    if (K.garoa > 0.01) {
      ctx.fillStyle = `rgba(55,72,92,${0.3 * K.garoa})`; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 0.75 * K.garoa;
      for (let i = 0; i < 140; i++) {
        const x = (sorte(i) * W + t * 40) % W, y = (sorte(i + 5) * H + t * 420) % H;
        traco(ctx, x, y, x - 2.5, y + 14, "rgb(205,228,255)", 1.3);
      }
      ctx.globalAlpha = 1;
    }
    if (K.neblina > 0.01) {
      ctx.globalAlpha = 0.3 * K.neblina;
      for (let i = 0; i < 7; i++) {
        const x = ((sorte(i + 130) * W + t * (5 + i * 2)) % (W + 440)) - 220, y = H * (0.56 + sorte(i + 140) * 0.34);
        oval(ctx, x, y, 270 * s, 40 * s, "#eef3f4"); oval(ctx, x + 100 * s, y + 12 * s, 210 * s, 30 * s, "#eef3f4");
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(226,236,239,${0.17 * K.neblina})`; ctx.fillRect(0, 0, W, H);
    }
    if (K.geada > 0.01) {
      ctx.fillStyle = `rgba(190,225,255,${0.2 * K.geada})`; ctx.fillRect(0, 0, W, H);
      const gelo = ctx.createLinearGradient(0, H * 0.6, 0, H);
      gelo.addColorStop(0, "rgba(240,250,255,0)"); gelo.addColorStop(1, `rgba(240,250,255,${0.4 * K.geada})`);
      ctx.fillStyle = gelo; ctx.fillRect(0, H * 0.6, W, H * 0.4);
      for (let i = 0; i < 60; i++) {
        const x = sorte(i + 200) * W, y = H * (0.66 + sorte(i + 230) * 0.32), a = Math.max(0, Math.sin(t * 2.2 + i * 1.7));
        ctx.globalAlpha = a * K.geada;
        traco(ctx, x - 5, y, x + 5, y, "#fff", 1.6); traco(ctx, x, y - 5, x, y + 5, "#fff", 1.6);
      }
      ctx.globalAlpha = 1;
    }
    if (K.minuano > 0.01) {
      ctx.globalAlpha = 0.6 * K.minuano;
      for (let i = 0; i < 30; i++) {
        const v = 260 + sorte(i + 310) * 200, x = (((sorte(i + 300) * W - t * v) % (W + 240)) + W + 240) % (W + 240) - 120;
        const y = H * (0.28 + sorte(i + 320) * 0.66), len = 36 + sorte(i + 330) * 56;
        traco(ctx, x, y, x + len, y + Math.sin(x * 0.02 + t) * 3, "#fff", 1.4);
      }
      ctx.globalAlpha = 0.9 * K.minuano;
      for (let i = 0; i < 7; i++) {
        const v = 200 + sorte(i + 340) * 160, x = (((sorte(i + 350) * W - t * v) % (W + 120)) + W + 120) % (W + 120) - 60;
        oval(ctx, x, H * (0.5 + sorte(i + 360) * 0.45) + Math.sin(t * 4 + i) * 10, 5, 2.4, i % 2 ? "#8fbf3f" : "#a9703a");
      }
      ctx.globalAlpha = 1;
    }
  }

  function medir() {
    const r = tela.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // a paisagem é macia: no celular basta 1 pixel por ponto, e no PC no máximo 1,25
    escala = innerWidth <= 760 ? 1 : Math.min(devicePixelRatio || 1, 1.25);
    W = r.width; H = r.height;
    for (const [c, x] of [[tela, ctx], [chao, gChao]]) { c.width = W * escala; c.height = H * escala; x.setTransform(escala, 0, 0, escala, 0, 0); }
    desenhar();
  }
  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (agora - anterior < 46) return; // ~20 quadros por segundo bastam: tudo aqui anda devagar
    const dt = Math.min(0.1, (agora - anterior) / 1000);
    anterior = agora;
    if (!animar || semMovimento.matches || !naTela || document.hidden || tampado()) return; // ninguém vê: não gasta bateria
    t += dt;
    for (const id in K) K[id] += ((id === climaAlvo ? 1 : 0) - K[id]) * Math.min(1, dt * 0.7);
    desenhar();
  }
  // Só desenha enquanto o campo aparece na tela (no celular ele sai de vista quando a loja rola)
  let naTela = true;
  new IntersectionObserver(([e]) => { const volta = e.isIntersecting && !naTela; naTela = e.isIntersecting; if (volta) desenhar(); }).observe(tela);
  const tampado = () => { const c = document.getElementById("constelacao"); return !!c && !c.hidden; };
  new ResizeObserver(medir).observe(tela);
  requestAnimationFrame(quadro);
  let assinatura = "";
  return {
    atualizar(novas, comAnimacao, comNatal = false) {
      const a = Object.values(novas).join() + comAnimacao + comNatal;
      if (a === assinatura) return;
      assinatura = a; qtd = { ...novas }; animar = comAnimacao; natal = comNatal;
      desenhar();
    },
    irPara(segundos) { t = segundos; desenhar(); },
    // O tempo do pampa mudou; "agora" troca sem esperar a transição (ao abrir o jogo e nos testes)
    clima(id, agora = false) {
      if (!(id in K)) id = "tempo";
      climaAlvo = id;
      if (agora || !animar || semMovimento.matches) for (const k in K) K[k] = k === id ? 1 : 0;
      desenhar();
    },
    escuro: () => ceuNa((t / 220 + 0.36) % 1).escuro,
  };
})();
