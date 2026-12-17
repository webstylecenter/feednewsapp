# FeedNews frontend

Vue 3 and Vite frontend written in strict TypeScript.

## Setup

Requires Node.js 22 and npm.

```bash
cd frontend
npm ci
npm run dev
```

With DDEV, the Vite development server proxies API requests to `https://feednews.ddev.site`.

## Quality checks

```bash
npm run lint
npm run check
npm run build
```

Run all three checks with:

```bash
npm run quality
```

`npm run check` runs `vue-tsc --noEmit` with `tsconfig.json`, including all Vue single-file components. TypeScript `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` must stay enabled. GitHub Actions runs `npm run quality` on pushes.

## Source conventions

- Vue components use `<script setup lang="ts">` with typed props and emits.
- Application code in `src/` must be TypeScript; do not add JavaScript files.
- Shared API response interfaces live in `src/types.ts`.
- Use `api<ResponseType>(path, options)` to specify the expected response; the generic documents the contract and does **not** validate untrusted server data at runtime.
- Prefer explicitly typed refs and nullable properties over `any`, non-null assertions or suppressed diagnostics.
- Catch thrown values as `unknown`; use `errorMessage()` or `ApiError` when the response status or data matters.
- Keep request and response types aligned with backend API changes.

## Production build

```bash
npm ci
npm run quality
```

Vite writes hashed build assets into `backend/public/build/`, and `vite-plugin-pwa` generates the web app manifest and service worker. Do not edit the generated assets manually.
