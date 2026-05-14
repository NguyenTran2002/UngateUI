# Ungate UI

Open-source React frontend for a multi-model LLM chat app.

## Status

This repository contains **only the frontend**. To run end-to-end, you need a compatible backend exposing the API described below. The backend is not included here.

## Backend contract

The UI expects an HTTP API mounted at `/api` (same-origin in production; proxied in dev via Vite). The full client-side surface lives in:

- `src/utils/api.ts` — conversations, messages, presets, settings, models, chat (SSE), regenerate
- `src/utils/imageUtils.ts` — image fetch (`/api/images/{file_id}`)
- `src/utils/usageApi.ts` — usage stats (`/api/usage`, `/api/usage/summary`)

Streaming responses use Server-Sent Events. Event names emitted by the backend: `token`, `reasoning`, `searching`, `done`, `error`.

## Quick start

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

By default the dev server proxies `/api/*` to `http://localhost:8000`. To point at a different backend:

```bash
cp .env.example .env
# edit .env
VITE_API_PROXY_TARGET=http://my-backend:8080 npm run dev
```

### Demo mode (no backend required)

To preview the UI with no backend connected, run with `VITE_DEMO_MODE=true`:

```bash
VITE_DEMO_MODE=true npm run dev
```

All `/api/*` requests are intercepted by an in-browser stub. The sidebar is seeded with three pre-baked conversations that exercise the main rendering surfaces:

- **Welcome to Ungate UI** — markdown, syntax-highlighted code, KaTeX math.
- **WWDC 2025 highlights** — search queries, a reasoning/thinking block, and cited sources.
- **Where is this place?** — a user message with an image attachment.

Sending a new message returns a canned, token-by-token streamed reply so the streaming UI animates as it would in production. New conversations/messages live in memory only — reloading the page resets the demo state.

A persistent amber banner across the top makes the demo mode obvious.

## Build

```bash
npm run build
```

Static assets land in `dist/`. In production, serve them behind a reverse proxy (nginx, Caddy, etc.) that routes `/api/*` to your backend on the same origin.

## Entry points

- `index.html` — main chat app at `/`
- `usage.html` — usage dashboard at `/usage`

A small Vite middleware rewrites `/usage` to `/usage.html` in dev. For production, configure your reverse proxy to do the equivalent.

## Tech stack

React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, react-markdown, KaTeX.

## License

Apache License 2.0. See [`LICENSE`](./LICENSE) and [`NOTICE`](./NOTICE).

## Contact

Nguyen Tran — `nguyen.tran.2002.work@gmail.com`
