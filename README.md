# Capivara Gauderia

Jogo incremental (estilo Cookie Clicker) com uma capivara vestida de gaúcho. Em português, sem anúncios, funciona sem internet.

- Jogo: pasta `www` (HTML, CSS e JavaScript puros, sem dependências).
- Instalável no celular como app (PWA): abra o endereço do site e use "Instalar app" (Android/Chrome) ou "Adicionar à Tela de Início" (iPhone/Safari).
- APK de Android: aba **Actions**, **Gerar APK**, **Run workflow**. O arquivo `app-debug.apk` sai no fim da execução (assinado com a chave de testes).

## Publicação

O site é publicado no GitHub Pages a cada envio para `main` (fluxo **Publicar site**). Endereço: https://eboooks.github.io/Capivara-gaud-ria/

O `vercel.json` também deixa o repositório pronto para o Vercel: não tem build, ele só serve a pasta `www`.

## Rodar no computador

    cd www
    python3 -m http.server 8000

e abrir http://localhost:8000.
