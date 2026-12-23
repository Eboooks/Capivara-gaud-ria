"use strict";
// Guarda o jogo inteiro no aparelho: depois da primeira visita ele abre sem internet.
const VERSAO = "capivara-v1";
const ARQUIVOS = [
  "./clima.js",
  "./constelacao.js",
  "./data.js",
  "./diario.js",
  "./eventos.js",
  "./fonts/OFL-Karla.txt",
  "./fonts/OFL-Rye.txt",
  "./fonts/karla-latin-500-normal.woff2",
  "./fonts/karla-latin-800-normal.woff2",
  "./fonts/rye-latin-400-normal.woff2",
  "./game.js",
  "./horta.js",
  "./icones.js",
  "./icones/icone-192.png",
  "./icones/icone-512.png",
  "./icones/maskable-512.png",
  "./index.html",
  "./inicio.js",
  "./janela.js",
  "./manifest.webmanifest",
  "./minijogos.js",
  "./paisagem.js",
  "./roupas.js",
  "./rules.js",
  "./som.js",
  "./style.css",
  "./tutorial.js",
  "./"
];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
