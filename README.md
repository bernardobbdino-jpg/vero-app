# Vero — Plataforma de IA

Chat com IA de propósito geral: perguntas, explicações, estudos, textos, código, análise de arquivos de texto e memória persistente por conversa.

## Arquitetura

```
Navegador (public/index.html)
        │  fetch('/api/chat')
        ▼
Backend Express (server.js)
        │  usa AI_API_KEY do .env
        ▼
Provedor de IA (API da Anthropic)
```

A chave de API **nunca** é enviada ao navegador — todas as chamadas ao modelo acontecem no servidor.

## Como instalar

Pré-requisito: [Node.js](https://nodejs.org) 18 ou superior.

```bash
npm install
```

## Como configurar a IA

1. Copie o arquivo de exemplo:
   ```bash
   cp .env.example .env
   ```
2. Abra `.env` e preencha `AI_API_KEY` com sua chave de API da Anthropic (ou de outro provedor compatível, ajustando `AI_API_BASE_URL`).
3. Opcionalmente ajuste `AI_MODEL` e `PORT`.

Se você não configurar `AI_API_KEY`, o app continua funcionando (sidebar, conversas, memória, configurações), mas o chat mostrará "Serviço de IA não configurado" ao invés de respostas — isso é proposital, para nunca fingir uma resposta que não é real.

## Como executar

```bash
npm run dev
```

Depois abra **http://localhost:3000** no navegador.

## Estrutura do projeto

```
vero-app/
├── server.js          # backend: rotas /api/chat e /api/status, chamada ao provedor de IA
├── public/
│   └── index.html      # frontend: interface completa (chat, sidebar, memória, configurações)
├── package.json
├── .env.example
└── README.md
```

## O que já funciona

- Chat com IA real (quando `AI_API_KEY` está configurada), com system prompt dinâmico baseado nas configurações de personalidade/idioma/nível de detalhe.
- Histórico de conversas, busca, fixar/arquivar/renomear/excluir — salvo no navegador (`localStorage` do próprio app, por sessão).
- Upload de arquivos de texto (.txt, .md, .csv, .json, código-fonte) — o conteúdo é lido de verdade e enviado ao modelo.
- Memória: você adiciona manualmente o que quer que a Vero lembre; pode desativar ou apagar tudo.
- Markdown com blocos de código, tabelas, listas.
- Tema claro/escuro, responsivo para celular.
- Rate limiting simples por IP no backend (30 mensagens / 10 min) e limite de tamanho de mensagem/arquivo.

## O que este projeto de referência **não** inclui (e como estender)

Este é um backend de referência focado na integração de IA. Para chegar a um produto multiusuário completo, os próximos passos seriam:

- **Autenticação real** (ex: [Passport.js](http://www.passportjs.org/), [Auth.js](https://authjs.dev/), ou Supabase Auth) — cadastro, login, sessões.
- **Banco de dados** (ex: PostgreSQL + Prisma, ou Supabase) para persistir conversas/mensagens/memórias por usuário no servidor, em vez de apenas no navegador.
- **Streaming de verdade** (Server-Sent Events) usando o parâmetro `stream: true` da API da Anthropic, em vez da revelação simulada no frontend atual.
- **Upload de PDF/DOCX/imagens**, com bibliotecas de extração de texto no backend (ex: `pdf-parse`, `mammoth`) e suporte multimodal (enviar imagens como `image` blocks para o modelo).
- **Deploy**: este servidor Express roda em qualquer host Node (Render, Railway, Fly.io, VPS). Basta configurar as variáveis de ambiente no painel do host — nunca commitar o `.env`.

## Segurança

- A chave de API fica só no servidor (variável de ambiente).
- O backend valida e limita o tamanho de mensagens antes de repassar ao provedor de IA.
- Erros do provedor de IA nunca vazam stack traces para o cliente.
- Rate limiting básico por IP evita abuso do endpoint.
