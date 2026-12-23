"use strict";
// Ícones originais (48x48) das construções e das melhorias.
const ICONES = (() => {
  const svg = c => `<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#3a2313" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${c}</g></svg>`;
  const cuia = '<path d="M14 21h20c3 9 1 18-6 21h-8c-7-3-9-12-6-21z" fill="#7f9236"/><ellipse cx="24" cy="21" rx="12" ry="4" fill="#dfe4e8"/><path d="M26 20L37 6" stroke="#8d969c" stroke-width="3.5" fill="none"/><path d="M16 29q8 4 16 0" stroke="#f2c230" fill="none"/>';
  const casa = (parede, telhado, extra = "") => `<path d="M9 23h30v19H9z" fill="${parede}"/><path d="M5 25L24 9l19 16z" fill="${telhado}"/><path d="M20 30h8v12h-8z" fill="#4a2c1a"/>${extra}`;
  const i = {
    cuia: svg(cuia),
    vo: svg('<circle cx="24" cy="11" r="6" fill="#e8e8e8"/><circle cx="24" cy="22" r="11" fill="#d9a57c"/><path d="M13 19q11-12 22 0-6-3-11-3t-11 3z" fill="#e8e8e8"/><path d="M9 44c1-14 29-14 30 0z" fill="#7a4a8c"/><circle cx="20" cy="23" r="3.2" fill="none"/><circle cx="29" cy="23" r="3.2" fill="none"/><path d="M21 29q3 2 6 0" fill="none"/>'),
    erval: svg('<path d="M24 44V26" fill="none" stroke-width="4"/><circle cx="15" cy="22" r="9" fill="#2c6b35"/><circle cx="33" cy="22" r="9" fill="#2c6b35"/><circle cx="24" cy="14" r="11" fill="#4c9446"/><path d="M20 14q4 4 9-3" fill="none" stroke="#bfe58a"/>'),
    carijo: svg(casa("#a5794a", "#d9ad46", '<path d="M34 9c-5-4 4-5 0-9" fill="none" stroke="#aab4b8" stroke-width="3"/>')),
    soque: svg('<path d="M14 25h20l-3 18H17z" fill="#8a5a2b"/><path d="M13 31h22" fill="none"/><rect x="21" y="4" width="6" height="24" rx="3" fill="#c99a5b"/><ellipse cx="24" cy="25" rx="10" ry="3" fill="#4c9446"/>'),
    bolicho: svg(casa("#3f8f86", "#d9c48a", '<rect x="14" y="18" width="20" height="8" rx="2" fill="#f2c230"/>')),
    ctg: svg(casa("#c99a5b", "#5d3b22", '<path d="M39 22V4" fill="none"/><path d="M39 4h8v4h-8z" fill="#2f7d46" stroke="none"/><path d="M39 8h8v4h-8z" fill="#c5332b" stroke="none"/><path d="M39 12h8v4h-8z" fill="#f2c230" stroke="none"/>')),
    fogo: svg('<path d="M24 4c10 11 13 18 10 25-2 6-6 8-10 8s-8-2-10-8c-2-6 3-11 5-15 1 5 3 6 4 6-1-6 0-11 1-16z" fill="#f2621f"/><path d="M24 21c5 6 6 14 0 14s-5-8 0-14z" fill="#ffd23a"/><path d="M9 37l30 8M39 37L9 45" fill="none" stroke="#6b4322" stroke-width="5"/>'),
    carreta: svg('<path d="M8 28c0-22 28-22 28 0z" fill="#e9e0c8"/><path d="M6 28h32v7H6z" fill="#8a5a2b"/><path d="M38 31h8" fill="none"/><circle cx="14" cy="37" r="7" fill="#c99a5b"/><circle cx="31" cy="37" r="7" fill="#c99a5b"/><path d="M14 30v14M7 37h14M31 30v14M24 37h14" fill="none" stroke-width="1.5"/>'),
    estancia: svg('<path d="M4 25h40v17H4z" fill="#f4efe2"/><path d="M2 26l9-13h26l9 13z" fill="#a63a2c"/><path d="M20 30h8v12h-8z" fill="#4a2c1a"/><path d="M8 30h7v6H8zM33 30h7v6h-7z" fill="#5d8bb0"/>'),
    minuano: svg('<path d="M14 45l10-28 10 28M18 35h12" fill="none" stroke-width="3"/><path d="M24 17L21 2h9zM24 17l15-3v9zM24 17l3 15h-9zM24 17L9 20v-9z" fill="#dfe4e8"/><circle cx="24" cy="17" r="4" fill="#c5332b"/>'),
    chaleira: svg('<path d="M14 18q10-14 20 0" fill="none" stroke-width="4"/><path d="M11 39c-5-26 31-26 26 0z" fill="#b9c4cc"/><path d="M35 27l10-9 1 5-8 12z" fill="#b9c4cc"/><path d="M17 27q1-5 6-7" fill="none" stroke="#fff"/><path d="M5 9l2 4 4 1-4 2-2 4-1-4-4-2 4-1z" fill="#f2c230"/>'),
    rodeio: svg('<path d="M4 40h40" fill="none" stroke-width="3"/><path d="M8 40V22M40 40V22M8 22h32M8 30h32" fill="none" stroke="#8a5a2b" stroke-width="3"/><path d="M13 28c0-6 6-8 11-8s9 3 9 8z" fill="#a87447"/><path d="M13 28l-3 8h4M33 28l3 8h-4" fill="#a87447"/><path d="M16 12l4-6 4 6zM28 14l3-5 3 5z" fill="#c5332b"/>'),
    usina: svg('<path d="M4 40h40v4H4z" fill="#8d969c"/><path d="M8 40V22h32v18z" fill="#dfe4e8"/><path d="M5 24l19-14 19 14z" fill="#5d8bb0"/><path d="M13 40V28h8v12zM27 40V28h8v12z" fill="#3a2313"/><path d="M18 8l6 6-4 1 3 7-8-8 4-1z" fill="#ffd23a"/>'),
    ferrovia: svg('<path d="M4 42h40" fill="none" stroke-width="3"/><path d="M8 30h22v10H8z" fill="#2b2b30"/><path d="M30 24h10v16H30z" fill="#c5332b"/><path d="M32 27h6v6h-6z" fill="#dfe4e8"/><path d="M12 30v-9h8v9z" fill="#2b2b30"/><circle cx="13" cy="41" r="4" fill="#8d969c"/><circle cx="24" cy="41" r="4" fill="#8d969c"/><circle cx="35" cy="41" r="4" fill="#8d969c"/><path d="M16 16c-4-4 3-5 0-9" fill="none" stroke="#aab4b8" stroke-width="3"/>'),
    porto: svg('<path d="M4 40c6 4 10-4 16 0s10-4 16 0 8 2 8 2v4H4z" fill="#3f78b0"/><path d="M10 34c0 6 6 8 12 8h12c6 0 10-4 11-8z" fill="#8a5a2b"/><path d="M24 33V8M24 10l12 18H24zM22 14L12 28h10z" fill="#f4efe2"/><path d="M24 8h8l-8 4z" fill="#c5332b"/>'),
    observatorio: svg('<path d="M10 44V24c0-12 28-12 28 0v20z" fill="#dfe4e8"/><path d="M10 24c0-12 28-12 28 0z" fill="#5d6a73"/><path d="M22 20L38 8l3 5-14 10z" fill="#8d969c"/><circle cx="12" cy="8" r="2" fill="#ffd23a" stroke="none"/><circle cx="40" cy="30" r="2" fill="#ffd23a" stroke="none"/><path d="M19 44V32h10v12z" fill="#3a2313"/>'),
    portal: svg('<path d="M8 44V20C8 4 40 4 40 20v24h-9V22c0-6-14-6-14 0v22z" fill="#6b4a2b"/><path d="M24 40c-7-6-8-12-2-20 1 4 3 5 4 4 0 4 6 5 6 10 0 4-3 6-8 6z" fill="#f2621f"/><path d="M24 38c-3-3-3-6 0-9 2 3 4 4 2 9z" fill="#ffd23a" stroke="none"/><path d="M6 12l3-3M42 12l-3-3M24 4v4" stroke="#7fe0d4" stroke-width="2.5" fill="none"/>'),
    querencia: svg('<path d="M4 44c4-10 12-14 20-14s16 4 20 14z" fill="#5aa13f"/><path d="M12 24h24v12H12z" fill="#f4efe2"/><path d="M9 25l15-11 15 11z" fill="#a63a2c"/><path d="M21 28h6v8h-6z" fill="#4a2c1a"/><path d="M24 4l2 5 5 1-4 4 1 5-4-3-4 3 1-5-4-4 5-1z" fill="#ffd23a" stroke-width="1.5"/>'),
    clique2: svg('<ellipse cx="24" cy="31" rx="13" ry="11" fill="#a87447"/><circle cx="11" cy="20" r="5" fill="#a87447"/><circle cx="19" cy="12" r="5" fill="#a87447"/><circle cx="29" cy="12" r="5" fill="#a87447"/><circle cx="37" cy="20" r="5" fill="#a87447"/>'),
    cliquePct: svg('<path d="M24 6c-2 10-10 12-14 24M24 6c3 12 12 14 12 28M24 6v26" fill="none" stroke="#8a5a2b" stroke-width="3"/><circle cx="10" cy="34" r="6" fill="#c5332b"/><circle cx="24" cy="36" r="6" fill="#c5332b"/><circle cx="37" cy="37" r="6" fill="#c5332b"/>'),
    global: svg('<path d="M9 40C6 16 22 7 42 8c0 22-10 36-33 32z" fill="#5aa13f"/><path d="M9 41q11-18 24-25" fill="none" stroke="#d8f2a8"/>'),
    cusco: svg('<path d="M10 16L6 5l12 6zM38 16l4-11-12 6z" fill="#6b4a2b"/><path d="M9 24C9 4 39 4 39 24c0 13-7 19-15 19S9 37 9 24z" fill="#c79a63"/><ellipse cx="24" cy="33" rx="9" ry="7" fill="#f1dfc0"/><circle cx="17" cy="21" r="2.5" fill="#2a1a0e"/><circle cx="31" cy="21" r="2.5" fill="#2a1a0e"/><ellipse cx="24" cy="30" rx="4" ry="3" fill="#2a1a0e"/><path d="M24 33v5" fill="none"/>'),
    pinhaoFreq: svg('<path d="M24 3c9 9 14 18 13 27-1 9-6 14-13 14s-12-5-13-14c-1-9 4-18 13-27z" fill="#ffcf2b"/><path d="M24 3c3 6 5 10 5 13H19c0-3 2-7 5-13z" fill="#8a5a00"/>'),
    mate: svg(cuia),
  };
  i.pinhaoDur = i.pinhaoFreq;
  return i;
})();
