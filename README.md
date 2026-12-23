# revancha-frontend

Installable web app of Revancha: React, Vite, Tailwind, TanStack Query and i18next. Cloudflare Pages serves the files at https://revancha.pages.dev, and `functions/` forwards `/api/*` to `revancha-backend`. Product rules and shared decisions live in `revancha-workspace`.

## Run

With the backend running on port 8787:

```bash
npm run dev
```

Open http://localhost:5173. No environment variables are needed.

## Layout

- `src/locales/es.json`: every text of the interface
- `src/api.ts`: types and requests; open screens refresh every 30 seconds
- `src/matchDraft.ts`: rules of the match form, without React
- `src/components/board.tsx`: 2D board art, pieces and score track
- `src/pages/`: one file per screen

A new game needs its texts in `es.json` and its art in `board.tsx`; everything else comes from the backend.

## Checks

```bash
npm run lint && npm run typecheck && npm test && npm run build
```
