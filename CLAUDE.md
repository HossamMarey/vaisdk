# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

This repo has not been scaffolded yet. The only real content is [grilling.md](grilling.md), the full build plan for **"Sahm"**: a bilingual (Arabic/English) AI chat demo where agent answers stream live as rich Markdown (code, math, Mermaid, charts, cited sources) with full RTL/LTR support. It is a portfolio piece for a React / React Native frontend role. **Read grilling.md before starting any work.** It is the spec, and it is split into phases (1, 1.5, 2, 2.5, 3–7). Work through them in order and don't start a phase until the previous one meets its acceptance criteria.

The folder is not a git repo yet. The plan expects small Conventional Commits (`feat:`, `fix:`, `perf:`, `test:`, `docs:`, `chore:`), because reviewers will read the history.

Once Phase 1 exists, update this file with the real commands and remove anything here that no longer matches.

## Commands (planned in grilling.md, not yet present)

- `pnpm dev`, `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm test` (Vitest at the root, one project per package)
- Run all three before every commit: `pnpm typecheck && pnpm lint && pnpm test`
- `pnpm gen:module <name>`: scaffolds a feature module. Every new feature starts this way.
- `pnpm brand:build`: regenerates the brand tokens from `DESIGN.md` (also runs as `predev`/`prebuild`)
- `npx @google/design.md lint DESIGN.md`: brand file lint, which must pass in CI
- `MOCK_LLM=1`: scripted token-by-token mock stream. It is the default when no API key is set.

## Architecture

pnpm monorepo: `apps/web` (Next.js 16 App Router, React 19), `apps/mobile` (Expo, bonus Phase 7), and `packages/{brand,markdown,shared,i18n,config}`. Workspace packages are imported as `@sahm/*`, and app code as `@/`.

- **`app/` only routes.** Route files are thin server components that compose public exports from `modules/*`. They hold no business logic.
- **Feature modules** live in `apps/web/modules/<feature>/` (subfolders `components/ services/ store/ queries/ hooks/ types/ constants/`, each only if needed). Other code may import a module **only through its `index.ts`**. Deep imports and cross-module internals are banned, and lint enforces this.
- **Dependency direction:** `app/` → `modules/` → `common/` → `packages/*`. Never the reverse. Code that two modules share moves to `common/` or a package.
- **State:** server data in TanStack Query, shared client state in Zustand, local UI state in `useState`. Never copy server data into stores.
- **Chat flow:** `useChat` (`@ai-sdk/react`) → `app/api/chat/route.ts` → `modules/chat/services/chat-stream.service.ts` → AI SDK `streamText` with Zod-typed tools (`searchWeb`, optional `getChartData`) → UI message parts → the `packages/markdown` renderer.
- **BYOK (`modules/ai-settings`):** the key lives in localStorage (Zustand `persist`, key `sahm.ai-settings.v1`, Zod-validated on read) and is sent per request in the `x-sahm-api-key` header. The server builds the provider per request. Never log the key or put it in errors or URLs. Providers and models come from the allowlist in `models.const.ts`, with no custom base URL. Provider errors are mapped to the typed codes in `chat-error-code.const.ts`, and raw provider messages are never forwarded.
- **Streaming Markdown engine (`packages/markdown`, the centrepiece, hand-written rather than a library):** split the text into top-level blocks. Every block except the last is final and rendered through a `React.memo` block with string equality, so only the last block re-renders. `repairIncomplete()` patches unclosed syntax in the last block only. Code is highlighted with Shiki only after its fence closes, and Mermaid and charts render only after their fences close, with reserved height to avoid layout shift. Code, math, Mermaid and charts are always `dir="ltr"`.

## Hard rules

- TypeScript strict, with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. No `any`, use `import type`, and no `!` without a comment. Validate every outside input with Zod (API, env, localStorage, LLM chart JSON).
- **Naming:** all files and folders are kebab-case, except Next.js reserved files. Use the suffixes `.service.ts`, `.interface.ts`, `.types.ts`, `.schema.ts`, `-store.ts`, `.const.ts`, `.util.ts`, `use-*.ts`, `use-*-query.ts`, `use-*-mutation.ts`, `*-keys.ts`, `-provider.tsx`, `-context.tsx`. Tests are co-located as `{name}.test.ts(x)`. Use named exports only, except where Next.js or config files need a default. Prefer `as const` objects over TS `enum`. The full tables are in grilling.md §3.3.
- **Identifiers:** interfaces have no `I` prefix, props types end in `Props`, hook result types end in `Result`, booleans start with `is`/`has`/`should`/`can`, constants are `UPPER_SNAKE_CASE`, and Zod schemas are `fooSchema`.
- **Brand:** `DESIGN.md` at the root is the single source of truth. Read it before any UI work. Never hard-code a color, font, radius or spacing value in `apps/*`, including arbitrary Tailwind values like `p-[13px]`. Edit `DESIGN.md` and run `pnpm brand:build`, and never touch `packages/brand/dist/` by hand.
- **RTL:** use logical utilities only (`ms-/me-/ps-/pe-/start-/end-/text-start/border-s`). `ml-/mr-/pl-/pr-/left-/right-/text-left/text-right` are banned. Messages and the composer use `dir="auto"`. Isolate inline code, URLs, numbers and citations with `<bdi>`. Mirror directional icons with `rtl:-scale-x-100`.
- No hard-coded user-facing strings. Everything goes through `next-intl` (web) or `i18next` (mobile), with keys in `packages/i18n/{en,ar}.json`.
- Before installing a package, check its current stable version and API, and look up current model IDs in each provider's docs. When the plan's versions or APIs differ from reality, use the latest stable and record the choice in `DECISIONS.md` (decision, why, alternatives).
- Keep components under about 150 lines and move the logic into hooks.

## Local skill

`.claude/skills/gemini-frontend-design` (a symlink into `.agents/skills/`, pinned in `skills-lock.json`) is available for UI design work. Brand decisions still come from `DESIGN.md`.
