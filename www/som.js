"use strict";
// Efeitos sonoros e o vaneiro: tudo sintetizado na hora, sem arquivos de áudio.
const Som = (() => {
  let ctx = null, saidaEfeitos, saidaMusica, ruido;
  let querEfeitos = true, querMusica = false, relogio = null, proximo = 0, compasso = 0;

  const VOL_MUSICA = 0.8;
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  function preparar(externo) {
    if (ctx) return ctx;
    ctx = externo || new AudioContext();
    const limite = ctx.createDynamicsCompressor();
    limite.connect(ctx.destination);
    saidaEfeitos = ctx.createGain(); saidaEfeitos.gain.value = 0.9; saidaEfeitos.connect(limite);
    saidaMusica = ctx.createGain(); saidaMusica.gain.value = VOL_MUSICA; saidaMusica.connect(limite);
    ruido = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  // Uma nota com ataque curto e cauda suave; "ate" faz o tom escorregar
  function nota(quando, freq, dur, { tipo = "triangle", vol = 0.1, ate = 0, saida = saidaEfeitos } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, quando);
    if (ate) o.frequency.exponentialRampToValueAtTime(ate, quando + dur);
    g.gain.setValueAtTime(0.0001, quando);
    g.gain.exponentialRampToValueAtTime(vol, quando + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, quando + dur);
    o.connect(g).connect(saida);
    o.start(quando); o.stop(quando + dur + 0.02);
  }
  function chiado(quando, dur, freq, vol, q = 1, ate = 0, saida = saidaEfeitos) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido;
    f.type = "bandpass"; f.Q.value = q;
    f.frequency.setValueAtTime(freq, quando);
    if (ate) f.frequency.exponentialRampToValueAtTime(ate, quando + dur);
    g.gain.setValueAtTime(vol, quando);
    g.gain.exponentialRampToValueAtTime(0.0001, quando + dur);
    s.connect(f).connect(g).connect(saida);
    s.start(quando); s.stop(quando + dur);
  }

  const EFEITOS = {
    // o "gluc" da bomba no fim do mate
    clique: (t, extra) => { const f = 240 + Math.random() * 90 + extra * 2; nota(t, f, 0.09, { tipo: "sine", vol: 0.14, ate: f * 2.1 }); chiado(t, 0.05, 1800, 0.05, 2); },
    compra: t => { nota(t, hz(79), 0.09, { tipo: "square", vol: 0.04 }); nota(t + 0.07, hz(86), 0.16, { tipo: "square", vol: 0.04 }); },
    venda: t => { nota(t, hz(72), 0.1, { vol: 0.08 }); nota(t + 0.08, hz(65), 0.16, { vol: 0.08 }); },
    melhoria: t => [72, 76, 79, 84].forEach((n, i) => nota(t + i * 0.055, hz(n), 0.18, { vol: 0.08 })),
    conquista: t => [67, 72, 76, 79, 84].forEach((n, i) => nota(t + i * 0.08, hz(n), i === 4 ? 0.45 : 0.14, { tipo: "square", vol: 0.035 })),
    brilho: t => [88, 91, 95, 100].forEach((n, i) => nota(t + i * 0.06, hz(n), 0.3, { tipo: "sine", vol: 0.07 })),
    estrela: t => [76, 83, 88].forEach((n, i) => nota(t + i * 0.1, hz(n), 0.8, { tipo: "sine", vol: 0.08 })),
    ave: t => { nota(t, 900, 0.14, { tipo: "sawtooth", vol: 0.05, ate: 420 }); nota(t + 0.13, 760, 0.16, { tipo: "sawtooth", vol: 0.04, ate: 380 }); },
    fogo: t => { chiado(t, 0.9, 300, 0.25, 0.8, 2600); nota(t, 110, 0.8, { tipo: "sine", vol: 0.12, ate: 440 }); },
    presente: t => [84, 88, 91, 88, 96].forEach((n, i) => nota(t + i * 0.07, hz(n), 0.2, { vol: 0.07 })),
    acerto: t => [72, 79, 84].forEach((n, i) => nota(t + i * 0.1, hz(n), 0.3, { vol: 0.1 })),
    erro: t => { nota(t, hz(55), 0.22, { tipo: "sawtooth", vol: 0.05 }); nota(t + 0.16, hz(50), 0.35, { tipo: "sawtooth", vol: 0.05 }); },
    osso: t => { for (let i = 0; i < 4; i++) chiado(t + i * i * 0.05, 0.05, 900 - i * 120, 0.35, 4); },
    galope: t => [0, 0.09, 0.18].forEach(d => chiado(t + d, 0.06, 320, 0.3, 3)),
    // clique certeiro: pancada grave e um brilho subindo
    certeira: t => { nota(t, hz(62), 0.16, { tipo: "sine", vol: 0.22, ate: hz(46) }); [84, 88, 91, 96].forEach((n, i) => nota(t + 0.03 + i * 0.045, hz(n), 0.22, { vol: 0.07 })); chiado(t, 0.09, 2600, 0.08, 2); },
    redondo: t => [79, 83, 86, 91].forEach((n, i) => nota(t + i * 0.06, hz(n), 0.18, { tipo: "square", vol: 0.03 })),
    fervura: t => chiado(t, 0.12, 700 + Math.random() * 900, 0.08, 3),
  };

  function toca(nome, extra = 0) {
    if (!querEfeitos) return;
    try {
      preparar();
      if (ctx.state === "suspended") ctx.resume();
      EFEITOS[nome]?.(ctx.currentTime, extra);
    } catch { /* sem áudio, o jogo segue */ }
  }

  // ---------- O vaneiro: composição original em ré maior, 32 compassos em 2/4 ----------
  // Gaita na melodia, violão no baixo e na levada, bumbo legüero marcando.
  // Cada nota: [midi, duração em semicolcheias]. 0 = pausa.
  const PARTE_A = [
    [[69, 1], [74, 1], [78, 2], [76, 1], [74, 1], [78, 2]], [[81, 3], [78, 1], [74, 2], [0, 2]],
    [[73, 1], [76, 1], [79, 2], [78, 1], [76, 1], [79, 2]], [[81, 3], [79, 1], [76, 2], [73, 2]],
    [[71, 1], [73, 1], [76, 2], [73, 1], [71, 1], [69, 2]], [[73, 2], [76, 1], [79, 3], [76, 2]],
    [[78, 1], [81, 1], [78, 1], [74, 1], [76, 2], [78, 2]], [[74, 4], [0, 2], [69, 2]],
  ];
  const PARTE_B = [
    [[83, 3], [83, 1], [81, 1], [79, 1], [74, 2]], [[79, 2], [83, 2], [86, 3], [83, 1]],
    [[81, 3], [81, 1], [79, 1], [78, 1], [74, 2]], [[78, 2], [81, 2], [86, 4]],
    [[85, 1], [83, 1], [81, 1], [79, 1], [76, 2], [73, 2]], [[76, 1], [79, 1], [81, 1], [83, 1], [85, 3], [81, 1]],
    [[86, 2], [81, 1], [78, 1], [81, 2], [78, 1], [74, 1]], [[74, 2], [78, 1], [74, 1], [0, 4]],
  ];
  const D = { baixo: [50, 45], acorde: [57, 62, 66] }, A = { baixo: [45, 52], acorde: [55, 61, 64] }, G = { baixo: [43, 50], acorde: [55, 59, 62] };
  const HARM_A = [D, D, A, A, A, A, D, D], HARM_B = [G, G, D, D, A, A, D, D];
  const MELODIA = [...PARTE_A, ...PARTE_A, ...PARTE_B, ...PARTE_A];
  const HARMONIA = [...HARM_A, ...HARM_A, ...HARM_B, ...HARM_A];
  const SEMI = 60 / 116 / 4; // 116 batidas por minuto

  // Duas palhetas levemente desafinadas dão o som de gaita
  function gaita(quando, midi, dur, vol) {
    const filtro = ctx.createBiquadFilter(), g = ctx.createGain();
    filtro.type = "lowpass"; filtro.frequency.value = 2800;
    g.gain.setValueAtTime(0.0001, quando);
    g.gain.linearRampToValueAtTime(vol, quando + 0.018);
    g.gain.setValueAtTime(vol, quando + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, quando + dur);
    filtro.connect(g).connect(saidaMusica);
    for (const [tipo, desafina] of [["sawtooth", -8], ["square", 9]]) {
      const o = ctx.createOscillator();
      o.type = tipo; o.frequency.value = hz(midi); o.detune.value = desafina;
      o.connect(filtro); o.start(quando); o.stop(quando + dur + 0.02);
    }
  }
  // Corda pinçada: começa brilhante e vai abafando
  function violao(quando, midi, dur, vol) {
    const o = ctx.createOscillator(), filtro = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth"; o.frequency.value = hz(midi);
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(3200, quando);
    filtro.frequency.exponentialRampToValueAtTime(400, quando + dur);
    g.gain.setValueAtTime(0.0001, quando);
    g.gain.exponentialRampToValueAtTime(vol, quando + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, quando + dur);
    o.connect(filtro).connect(g).connect(saidaMusica);
    o.start(quando); o.stop(quando + dur + 0.02);
  }
  const bumbo = (quando, vol) => nota(quando, 130, 0.16, { tipo: "sine", vol, ate: 55, saida: saidaMusica });

  function tocarCompasso(n, quando) {
    const { baixo, acorde } = HARMONIA[n];
    const em = p => quando + SEMI * p;
    let t = quando;
    for (const [midi, dur] of MELODIA[n]) {
      if (midi) gaita(t, midi, dur * SEMI * 0.92, 0.05);
      t += dur * SEMI;
    }
    // bumbo na batida do vaneiro: pum . . pum pum . pum .
    for (const [p, vol] of [[0, 0.2], [3, 0.09], [4, 0.17], [6, 0.11]]) bumbo(em(p), vol);
    violao(em(0), baixo[0], SEMI * 3, 0.09);
    violao(em(4), baixo[1], SEMI * 2, 0.08);
    for (const [p, vol] of [[2, 0.022], [3, 0.016], [6, 0.028], [7, 0.018]]) {
      acorde.forEach((midi, i) => violao(em(p) + i * 0.008, midi, SEMI * 1.2, vol));
      chiado(em(p), 0.035, 6000, vol * 1.6, 0.9, 0, saidaMusica);
    }
    for (const midi of acorde) { gaita(em(2), midi, SEMI * 1.3, 0.009); gaita(em(6), midi, SEMI * 1.3, 0.009); }
  }
  function agendar() {
    if (ctx.state !== "running") return;
    if (proximo < ctx.currentTime) proximo = ctx.currentTime + 0.05;
    while (proximo < ctx.currentTime + 0.5) {
      tocarCompasso(compasso, proximo);
      compasso = (compasso + 1) % MELODIA.length;
      proximo += SEMI * 8;
    }
  }
  function ligarMusica(sim) {
    querMusica = sim;
    clearInterval(relogio); relogio = null;
    if (saidaMusica) saidaMusica.gain.setTargetAtTime(sim ? VOL_MUSICA : 0, ctx.currentTime, 0.05);
    if (!sim || document.hidden) return;
    try {
      preparar();
      saidaMusica.gain.setTargetAtTime(VOL_MUSICA, ctx.currentTime, 0.05);
      ctx.resume();
      compasso = 0; proximo = ctx.currentTime + 0.1;
      relogio = setInterval(agendar, 150);
    } catch { /* sem áudio */ }
  }

  document.addEventListener("visibilitychange", () => { if (querMusica) ligarMusica(true); });
  // Navegadores só liberam áudio depois de um toque na página
  const destravar = () => { if (querMusica) { if (!relogio) ligarMusica(true); else ctx?.resume(); } };
  addEventListener("pointerdown", destravar);
  addEventListener("keydown", destravar);

  return {
    toca, ligarMusica,
    efeitos(sim) { querEfeitos = sim; },
    compassos: MELODIA.map(c => c.reduce((t, [, d]) => t + d, 0)),
    // usado pelos testes para renderizar a música fora do tempo real
    renderizar(offline) { preparar(offline); MELODIA.forEach((_, i) => tocarCompasso(i, i * SEMI * 8)); return offline.startRendering(); },
    duracao: MELODIA.length * SEMI * 8,
  };
})();
