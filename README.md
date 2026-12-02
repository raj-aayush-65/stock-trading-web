# Stock Trading — Web (React + Vite)

Responsive web client for the Stock Trading app.

- **Framework:** React 19 + TypeScript
- **Build tool:** Vite
- **Data fetching:** TanStack Query
- **Routing:** React Router
- **Components:** Material UI with Emotion, wrapped by `src/ui/`
- **Icons:** `@mui/icons-material`, named exports through `src/ui/icons`
- **Tooling:** ESLint + Prettier + `tsc` (same `check:fix` convention as the rest of the repo)

> Status: **auth implemented.** Login/signup screens, a typed API client with
> refresh-on-401, route guards, and a live WebSocket heartbeat indicator. The
> dashboard shows an explicit unconnected empty state, without fabricated prices.

Material UI is the approved free web component library. Reuse `src/ui/` wrappers
for buttons, inputs, cards, badges, icon buttons, empty states and feedback.
`MaterialThemeProvider` maps the existing persisted theme to Material UI once at
the app root. Semantic HTML page structure is allowed; hand-written SVG icons and
native button/input replacements are rejected by ESLint outside tests. No paid
MUI X components or external icon/font service is used.

For NIFTY futures historical research, select a candle in the preview to chart
and analyse at most the preceding 500 returned candles, including that candle.
The chart overlays entry, stop and target references when the SMC rules return
a setup; the analysis panel explains the gates and level calculations. These
are snapshot references, not verified historical fills or live instructions:
some levels may only become known after a past trigger and may already have
been crossed. Data completeness, freshness, candle closure and accuracy are
unverified. Option-premium analysis, other markets and position-specific exit
guidance are not provided by this preview. Higher- and lower-timeframe labels
are single-interval heuristics, not multi-timeframe confirmation.

---

## Project layout

```
stock-trading-web/
  index.html
  src/
    main.tsx            app bootstrap (React Query provider)
    App.tsx             router composition (public + guarded routes)
    config/env.ts       typed access to VITE_ env vars
    lib/                apiClient (fetch wrapper + refresh) and apiError mapper
    ui/                 in-repo component library (no Storybook)
      tokens.ts         design tokens (color, space, radius, font)
      Button.tsx / Input.tsx / Skeleton.tsx
      index.ts          barrel export
    features/
      auth/             Login/Signup screens, AuthContext, tokenStore, api
      dashboard/        post-login screen (sample data + skeleton)
      realtime/         useHeartbeat + LiveIndicator (WebSocket)
  e2e/                  Playwright specs
  vite.config.ts
  tsconfig*.json
  eslint.config.js
  .prettierrc
  .env / .env.dev / .env.prod   public config per mode (committed)
```

## Forms & validation

The form stack is zod + react-hook-form + the in-repo UI components:

1. Define a `zod` schema and infer the values type.
2. `useForm({ resolver: zodResolver(schema) })` for client-side validation.
3. On submit, call the API. If it returns the standard error envelope (see the
   backend README), `applyApiFieldErrors(body, setError)` pushes each
   server-side field error into the form, and you focus the first one with
   `setFocus`.

`src/features/auth/LoginScreen.tsx` and `SignupScreen.tsx` are complete working
references of this pattern — copy them for new forms.

## UI components

`src/ui/` is a lightweight, in-repo component library — no separate package, no
Storybook. Components read from `tokens.ts` so the app restyles from one place.
Add new components here and export them from `ui/index.ts`. Keep them small and
composable; this is deliberately not a full design system.

## Setup

```powershell
npm install
Copy-Item .env.example .env
```

## Scripts

```powershell
npm run dev          # start dev server at http://localhost:5173
npm run build        # typecheck + production build
npm run preview      # preview the production build

npm run test         # unit/component tests (Vitest)
npm run test:watch   # Vitest in watch mode
npm run test:cov     # unit tests + coverage (80% floor, fails below)
npm run test:e2e     # end-to-end tests (Playwright; starts the dev server)

npm run check        # format:check + lint + typecheck + test:cov
npm run check:fix    # format + lint:fix + typecheck + test:cov
```

Testing stack: **Vitest + Testing Library** for unit/component tests,
**Playwright** for end-to-end. Coverage is gated at 80% (see `vite.config.ts`).
Run `npx playwright install chromium` once before `test:e2e`.

## Environment variables

Only variables prefixed with `VITE_` are exposed to the browser bundle. Never
put secrets in them. See `.env.example`.

- `VITE_API_URL` — base URL of the backend API (default `http://localhost:8000`).
- `VITE_APP_ENV` — environment label.
