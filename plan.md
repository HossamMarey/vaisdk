# plan.md — "Sahm" bilingual AI chat demo

> A portfolio demo built for a **Frontend Engineer (React / React Native)** application.
> The target company is building an AI answer engine in Arabic and English (web + iOS + Android).
> This demo shows their core screen: a chat where agent answers stream live as rich Markdown
> (code, math, diagrams, charts, cited sources) with full RTL/LTR support.

**Time budget: 5 focused days** (+2 optional for mobile). Ship a small project that works perfectly instead of a large one that half works.
"Sahm" (سهم, arrow) is a working name. Change it if you want.

---

## 0. Instructions for Claude Code

- Work **phase by phase**, in order. Do not start a phase until the previous one meets its acceptance criteria.
- Make **small, well-described commits** (Conventional Commits: `feat:`, `fix:`, `perf:`, `test:`, `docs:`, `chore:`). Reviewers will read the history.
- Use **TypeScript strict mode** everywhere (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`). No `any`.
- Before installing a package, **check its current stable version and API docs**. The stack below names versions from the job post. If a version doesn't exist yet or its API differs from what you expect, use the latest stable version and note the choice in `DECISIONS.md`.
- After each phase, run `pnpm typecheck && pnpm lint && pnpm test` and fix everything before committing.
- Big, hard-to-reverse decisions are ADRs in `docs/adr/`. Keep a running `DECISIONS.md` for small ones only (short entries: decision, why, alternatives); its first line links to `docs/adr/`. Never record a decision in both.
- Domain terms are defined in `GLOSSARY.md`. Use its words in code, commits and docs.
- Never commit secrets. Use `.env.example`.
- **Structure rule:** follow sections 3.1–3.5 exactly: module-based architecture, kebab-case files with the listed suffixes, imports through each module's `index.ts`. New features start with `pnpm gen:module <name>`.
- **Brand rule:** `DESIGN.md` at the repo root is the single source of truth for the visual identity (see Phase 1.5). Read it before any UI work. Never hard-code a color, font, radius or spacing value in `apps/*`. Use the generated tokens only. To change the look, edit `DESIGN.md` and run `pnpm brand:build`, never the generated files.

---

## 1. Goals and non-goals

### Goals (what the reviewer should see in 60 seconds)
1. Answers **stream in live** with no flicker or layout jumps, even with code, math and diagrams arriving mid-stream.
2. **Arabic ⇄ English** switch: the whole UI flips direction correctly, and mixed-language content inside one message renders correctly.
3. **Tool-call states**: the agent visibly "searches", then the answer cites sources inline with footnote chips.
4. **Performance proof**: only the last Markdown block re-renders while tokens arrive, with profiler numbers in the README.
5. **Polish**: shadcn/ui, careful motion, keyboard + touch composer, accessible.
6. **Bonus**: an Expo app in the same monorepo reusing shared packages.

### Non-goals (mention as "next steps" in the README)
- Full auth (better-auth with Google / passkeys / email codes) — optionally a stub UI only.
- Database persistence (Drizzle + PostgreSQL) — use history saved in the browser (IndexedDB).
- Cloudflare Workers deployment — deploy to Vercel.
- Real billing, guest limits, invitations.
- Web search in Live mode (tool calls and citations are shown in Demo mode only, see ADR 0003).
- Rate limiting.

---

## 2. Stack

| Area | Choice |
|---|---|
| Monorepo | pnpm workspaces, Node 24, Turborepo (optional) |
| Web | Next.js 16 App Router, React 19, TypeScript strict |
| Brand system | [`DESIGN.md`](https://github.com/google-labs-code/design.md) (Google Labs format, CLI `@google/design.md`): YAML tokens + prose, exported to Tailwind v4 `@theme`, W3C DTCG JSON and TS tokens for React Native |
| Styling | Tailwind CSS v4, shadcn/ui (Radix), `motion` for animation |
| AI | Vercel AI SDK (`ai`, `@ai-sdk/react`) + one provider (`@ai-sdk/openai`, `@ai-sdk/anthropic` or `@ai-sdk/google`) |
| Validation | Zod |
| Data fetching | TanStack Query (for history/sources lists) |
| Markdown | unified: `remark-parse`, `remark-gfm`, `remark-math`, `rehype-katex`, Shiki for highlighting, Mermaid (lazy), Recharts for charts |
| Lists | `@tanstack/react-virtual` (or `virtua`) |
| Composer | Tiptap 3, styling Markdown as it's typed (ADR 0008) |
| i18n | `next-intl` (web), `i18next` + `react-i18next` (mobile), shared message JSON |
| Mobile | Expo SDK 58, React Native 0.88, Expo Router, Reanimated, Gesture Handler, `@gorhom/bottom-sheet`, `expo-haptics` |
| Tests | Vitest + React Testing Library; Playwright for 1–2 e2e smoke tests |
| Lint/format | ESLint (flat config) + Prettier (Biome lacks the rules in section 3.5, see ADR 0007) |

---

## 3. Repository structure

```
sahm/
├─ apps/
│  ├─ web/                    # Next.js 16 App Router (full tree in section 3.1)
│  └─ mobile/                 # Expo app (Phase 7), same module layout under src/
├─ DESIGN.md                 # ★ brand source of truth (tokens + rules)
├─ packages/
│  ├─ brand/                  # build pipeline: DESIGN.md → theme.css, tokens.json, tokens.ts
│  │  ├─ scripts/build.ts
│  │  └─ dist/                # generated, never edited by hand
│  ├─ markdown/               # streaming Markdown engine: pure-TS core + React renderer with injected components (ADR 0005)
│  ├─ shared/                 # Zod schemas, message/tool types, scripted answers (demo/), bidi utils
│  ├─ i18n/                   # en.json, ar.json + typed keys
│  └─ config/                 # tsconfig, eslint, tailwind presets
├─ GLOSSARY.md
├─ DECISIONS.md
├─ docs/adr/
├─ README.md
└─ plan.md
```

### 3.1 Web app: module-based architecture

The rule: **`app/` only routes; features live in `modules/`.** A route file imports a module's public parts and composes them. It holds no business logic.

```
apps/web/
├─ app/                              # Next.js routing ONLY (thin files)
│  ├─ [locale]/
│  │  ├─ layout.tsx                  # <html lang dir>, providers
│  │  ├─ page.tsx                    # redirects to /chat
│  │  ├─ chat/
│  │  │  ├─ page.tsx                 # renders <ChatScreen /> from modules/chat
│  │  │  └─ [id]/page.tsx
│  │  ├─ brand/page.tsx              # renders <BrandGuide /> from modules/brand-guide
│  │  └─ bench/page.tsx              # renders <StreamBench /> from modules/bench
│  └─ api/chat/route.ts              # calls modules/chat/services/chat-stream.service.ts
├─ common/                           # shared across modules (no feature logic)
│  ├─ components/
│  │  ├─ ui/                         # shadcn + basic elements (button.tsx, sheet.tsx)
│  │  ├─ features/                   # shared complex pieces (language-switcher.tsx, theme-toggle.tsx)
│  │  └─ providers/                  # query-provider.tsx, theme-provider.tsx, intl-provider.tsx
│  ├─ hooks/                         # use-media-query.ts, use-reduced-motion.ts
│  ├─ store/                         # global UI state only (ui-store.ts)
│  ├─ styles/                        # globals.css (imports brand theme)
│  ├─ types/                         # shared app-level types
│  └─ utils/                         # cn.util.ts, format-number.util.ts
├─ config/
│  ├─ app-routes.const.ts            # typed route builders: APP_ROUTES.chat(id)
│  ├─ env.config.ts                  # Zod-validated env vars
│  └─ http.config.ts                 # fetch wrapper defaults (base URL, timeouts)
├─ i18n/                             # next-intl routing + request config
├─ lib/                              # third-party setup (shiki.lib.ts, mermaid.lib.ts)
├─ services/                         # app-wide API services
│  └─ http.service.ts                # typed fetch wrapper (no axios: streaming needs fetch)
└─ modules/                          # ★ feature modules
   ├─ chat/                          # thread, messages, composer, follow-scroll
   ├─ ai-settings/                   # welcome dialog, provider/key/model/effort store, key validation
   ├─ tool-calls/                    # tool-call cards and sources
   ├─ history/                       # sidebar, conversations list (IndexedDB)
   ├─ auth/                          # sign-in stub (optional)
   ├─ brand-guide/                   # /brand style guide
   └─ bench/                         # streaming performance bench
```

### 3.2 Feature module layout

Every module follows the same shape. Create only the folders a module needs.

```
modules/chat/
├─ components/                       # chat-screen.tsx, message-list.tsx, composer.tsx
├─ services/                         # chat-stream.service.ts, chat-message.interface.ts
├─ store/                            # chat-store.ts, chat-store-provider.tsx
├─ queries/                          # use-conversations-query.ts, use-delete-conversation-mutation.ts, chat-keys.ts
├─ hooks/                            # use-follow-scroll.ts, use-composer.ts
├─ types/                            # chat.types.ts
├─ constants/                        # chat.const.ts
└─ index.ts                          # ★ public API: the only file other code may import
```

Module boundaries
- Other code imports a module **only through its `index.ts`** (`@/modules/chat`), never deep paths (`@/modules/chat/hooks/...`). Enforce with ESLint `no-restricted-imports` or `eslint-plugin-boundaries`.
- Modules don't import each other's internals. If two modules need the same thing, move it to `common/` or a `packages/*` workspace.
- Dependency direction: `app/` → `modules/` → `common/` → `packages/*`. Never the reverse.
- `"use client"` only on the components that need it (leaf components). Keep `page.tsx` and layouts as server components.

Mobile (`apps/mobile/src/`) uses the same `common/`, `modules/`, `config/`, `services/` layout, with Expo Router's `app/` folder holding routes only.

### 3.3 Naming conventions

**Files and folders: always kebab-case.** Next.js reserved files (`page.tsx`, `layout.tsx`, `route.ts`, `loading.tsx`, `error.tsx`, `not-found.tsx`) keep their required names.

| Kind | File pattern | Example | Rules |
|---|---|---|---|
| Component | `{name}.tsx` | `message-bubble.tsx` → `MessageBubble` | One exported component per file. Named exports, no default (except Next.js route files). |
| Provider | `{name}-provider.tsx` | `chat-store-provider.tsx` | Context providers; co-locate with the context/store. |
| Context | `{name}-context.tsx` | `theme-context.tsx` | Context definitions; co-locate with the provider. |
| Hook | `use-{name}.ts` | `use-follow-scroll.ts` → `useFollowScroll` | Always `use-` prefix; explicit return type (`UseFollowScrollResult`). |
| Service | `{name}.service.ts` | `chat-stream.service.ts` | API calls and business logic, no React. |
| Interface | `{name}.interface.ts` | `chat-message.interface.ts` | One main interface per file (its small helper types may live with it). No `I` prefix. |
| Types | `{name}.types.ts` | `tool-call.types.ts` | Related type aliases and unions grouped together. |
| Schema | `{name}.schema.ts` | `chart-spec.schema.ts` | Zod schemas; export the inferred type next to it (`type ChartSpec = z.infer<typeof chartSpecSchema>`). |
| Store | `{name}-store.ts` | `chat-store.ts` | Zustand store (or React context) logic. |
| Query | `use-{name}-query.ts` | `use-conversations-query.ts` | TanStack Query read hooks. |
| Mutation | `use-{name}-mutation.ts` | `use-rename-conversation-mutation.ts` | TanStack Query write hooks. |
| Query keys | `{feature}-keys.ts` | `chat-keys.ts` | All keys for a feature in one factory object (`chatKeys.list()`, `chatKeys.detail(id)`). |
| Constants | `{name}.const.ts` | `chat.const.ts` | Values in `UPPER_SNAKE_CASE`, `as const`. |
| Enums | `{name}.enum.ts` | `tool-call-status.enum.ts` | Prefer `as const` objects + union types over TS `enum` (works better with `erasableSyntaxOnly` and tree-shaking). |
| Utils | `{name}.util.ts` | `detect-dir.util.ts` | Pure functions only; place in the module that uses them, or `common/utils/` if shared. |
| Tests | `{name}.test.ts(x)` | `split-blocks.test.ts` | Co-located next to the file under test, same base name. |

**Code identifiers**

| Kind | Style | Example |
|---|---|---|
| Component | PascalCase | `ToolCallCard` |
| Props interface | PascalCase + `Props` | `ToolCallCardProps` (lives in the component file) |
| Interface / type | PascalCase, no `I` prefix | `ChatMessage`, `MessageRole` |
| API response type | PascalCase + `Response` | `ConversationListResponse` |
| Utility / generic type | PascalCase + `Type` | `PaginationType` |
| Hook | camelCase, `use` prefix | `useFollowScroll` |
| Hook result | PascalCase + `Result` | `UseFollowScrollResult` |
| Function | camelCase, verb + noun | `splitBlocks()`, `handleSubmit()` |
| Event handler props / handlers | `on*` props, `handle*` functions | `onSend` / `handleSend` |
| Variable | camelCase | `visibleMessages` |
| Boolean | `is` / `has` / `should` / `can` prefix | `isStreaming`, `hasError`, `shouldFollow` |
| Constant | UPPER_SNAKE_CASE | `MAX_OUTPUT_TOKENS` |
| Zod schema | camelCase + `Schema` | `chartSpecSchema` |

Example

```tsx
// modules/tool-calls/components/tool-call-card.tsx
import type { ToolCallStatus } from "../types/tool-call.types";

interface ToolCallCardProps {
  toolName: string;
  status: ToolCallStatus;
  onRetry?: () => void;
}

export const ToolCallCard = ({ toolName, status, onRetry }: ToolCallCardProps) => {
  const isPending = status === "pending";
  // ...
};
```

### 3.4 Code rules

- **Types:** `import type` for type-only imports. No `any`, no non-null `!` without a comment. Validate everything from outside (API, env, localStorage, LLM chart JSON) with Zod.
- **shadcn first:** use a shadcn component wherever one fits; build your own only after searching shadcn and finding none (ADR 0009).
- **Components:** small and focused (aim < 150 lines). Extract logic into hooks; components mostly render.
- **State:** server data in TanStack Query; shared client state in Zustand stores; local UI state in `useState`. No server data copied into stores.
- **Imports:** path alias `@/` for app code, `@sahm/*` for workspace packages. Order: external → `@sahm/*` → `@/` → relative (auto-sorted by the linter).
- **Styling:** tokens only (see the brand rule), logical properties only (RTL), `cn()` for class merging, `cva()` for variants.
- **Strings:** no hard-coded user-facing text; everything goes through `next-intl` / `i18next` keys.
- **Exports:** named exports everywhere except Next.js route files and config files that require default exports.

### 3.5 Enforcement (set up in Phase 1)

- `eslint-plugin-check-file`: kebab-case for all files and folders; suffix patterns above (`*.service.ts`, `use-*.ts`, …).
- `@typescript-eslint/naming-convention`: identifier rules from the table (booleans, constants, no `I` prefix, `Props` suffix).
- `no-restricted-imports` / `eslint-plugin-boundaries`: module public-API rule and dependency direction.
- `import/order` for import order.
- A `pnpm gen:module <name>` script (plop or a small Node script) that scaffolds a module with the standard folders and an `index.ts`, so every new feature starts with the right shape.

---

## 4. Phases

### Phase 1 — Monorepo scaffold (≈ 2–3 h)

Tasks
- `pnpm init` workspace, `pnpm-workspace.yaml`, root scripts: `dev`, `build`, `typecheck`, `lint`, `test`.
- Shared `tsconfig` base with strict flags. Shared ESLint/Prettier.
- Create the `common/`, `config/`, `services/`, `modules/` skeleton from section 3.1, the `@/` alias, the ESLint rules from section 3.5 and the `gen:module` script. Write `CLAUDE.md` with the structure and naming rules (short version of section 3) so every Claude Code session follows them.
- Create `apps/web` with Next.js 16 + Tailwind v4 + shadcn/ui init.
- Create `packages/shared`, `packages/markdown`, `packages/i18n` as internal TS packages.
- Vitest configured at root with per-package projects.
- GitHub Actions: install → typecheck → lint → test on every push.

Acceptance
- `pnpm dev` runs the web app; `pnpm test` runs (even with one placeholder test); CI is green.
- A file named `MessageCard.tsx` or a deep import into another module fails `pnpm lint`.

---

### Phase 1.5 — Brand system with DESIGN.md (≈ 3–4 h)

**Why:** one file controls the whole visual identity across web and mobile. Changing the brand later (colors, fonts, radius, spacing, component styles) means editing `DESIGN.md` and running one command. AI agents (Claude Code, Stitch, others) read the same file, so anything they generate stays on-brand. This also matches the job's "eye for detail" requirement.

**About the format** (check `npx @google/design.md spec` for the current version. It is still `alpha`, so pin the package version)
- Two layers in one Markdown file: **YAML design tokens** (exact values, in front matter) + **prose** (why and how to use them).
- Top-level token groups: `colors`, `typography`, `rounded`, `spacing`, `components`. References look like `{colors.primary}`.
- Component properties: `backgroundColor`, `textColor`, `typography`, `rounded`, `padding`, `size`, `height`, `width`. States are separate entries (`button-primary-hover`).
- Sections, in this order: Overview (Brand & Style) → Colors → Typography → Layout → Elevation & Depth → Shapes → Components → Do's and Don'ts.
- CLI: `lint` (structure, broken refs, WCAG AA contrast), `diff` (token-level changes and regressions between two versions), `export --format css-tailwind | json-tailwind | dtcg`, `spec`.

**Tasks**
1. Create `DESIGN.md` at the repo root with the "Sahm" identity:
   - **Overview:** personality (calm, precise, trustworthy, bilingual-first), how Arabic and English share the same visual weight.
   - **Colors:** `primary`, `on-primary`, `surface`, `on-surface`, `surface-muted`, `border`, `accent`, `success`, `warning`, `danger`, `citation`, `code-bg`. Add dark-mode values as a parallel set with a `-dark` suffix (`surface-dark`, …) and explain the convention in prose. Use `oklch()` values.
   - **Typography:** `display`, `heading-lg/md/sm`, `body-lg/md/sm`, `label`, `code`. Separate Arabic entries (`body-md-ar`, …) with an Arabic family (IBM Plex Sans Arabic or Noto Sans Arabic) and a larger line height for diacritics. `code` always uses a monospace Latin font.
   - **Layout:** spacing scale (`xs` → `3xl`), message max-width, composer height, sidebar width.
   - **Elevation & Depth, Shapes:** radius scale (`sm`, `md`, `lg`, `full`), when to use shadow vs border.
   - **Components:** `button-primary` (+ `-hover`, `-pressed`, `-disabled`), `button-ghost`, `message-user`, `message-assistant`, `composer`, `tool-call-card`, `source-chip`, `code-block`, `sheet`.
   - **Do's and Don'ts:** e.g. "use logical spacing only", "never place code blocks RTL", "max one accent color per screen", "motion ≤ 200 ms, respect reduced motion".
2. `packages/brand/scripts/build.ts` (`pnpm brand:build`):
   - Run `lint` with `@google/design.md/linter`. Fail on any error, and print contrast warnings.
   - `export --format css-tailwind` → `dist/theme.css` (Tailwind v4 `@theme` block).
   - `export --format dtcg` → `dist/tokens.json` (W3C Design Tokens).
   - Generate `dist/tokens.ts` from the DTCG JSON: a typed `as const` object for React Native (convert `rem` → px numbers and `oklch` → hex, since RN doesn't support oklch).
   - Generate `dist/shadcn.css`: maps tokens to shadcn's CSS variables (`--background`, `--foreground`, `--primary`, `--radius`, …) in `:root` and `-dark` tokens to `.dark`. shadcn components then follow the brand with no edits.
   - Generate `dist/components.ts`: the `components` tokens as typed objects. Use them in `cva()` variants (web) and StyleSheets (mobile).
   - Add a header to every generated file: `/* GENERATED from DESIGN.md — do not edit */`.
3. Wire it in:
   - `apps/web/app/globals.css`: `@import "tailwindcss"; @import "@sahm/brand/theme.css"; @import "@sahm/brand/shadcn.css";`
   - `apps/mobile`: `import { tokens } from "@sahm/brand"` (Phase 7).
   - `predev` and `prebuild` scripts run `brand:build`, so the output is never stale.
4. Guardrails in CI:
   - `npx @google/design.md lint DESIGN.md` must pass.
   - On pull requests, `diff` the base branch's `DESIGN.md` against the new one and post the token changes as a job summary.
   - A check that fails if `apps/` contains raw hex/rgb/oklch colors or arbitrary values like `p-[13px]`.
5. Add to `CLAUDE.md` (created in Phase 1) a brand section telling agents: "Read DESIGN.md before any UI change. Use only generated tokens. Run `pnpm brand:build` after editing DESIGN.md." Optionally append the output of `npx @google/design.md spec --rules-only`.
6. Build a `/[locale]/brand` page: a live style guide rendered from the generated tokens (color swatches with contrast ratios, type scale in Arabic and English, spacing, radii, every component and its states). Reviewers can see the system, and you can confirm a rebrand in one place.

**Test the "change anytime" promise:** create `DESIGN.alt.md` (a different palette, font and radius), swap it in, run `pnpm brand:build`, and confirm web and mobile both change with zero code edits. Record a before/after GIF for the README.

Acceptance
- `DESIGN.md` lints clean (no errors, no contrast warnings).
- No raw design values anywhere in `apps/`.
- Swapping in `DESIGN.alt.md` restyles the whole product with one command.

---

### Phase 2 — Streaming chat core (≈ 4–6 h)

**API route** `apps/web/app/api/chat/route.ts`
- The request body carries `mode: "live" | "demo"`. The server never holds an AI key (ADR 0002): there is no env key and no `MOCK_LLM` switch.
- **Live mode**: AI SDK `streamText` with a system prompt that asks the model to answer in the user's language and use Markdown, code, LaTeX (`$…$`, `$$…$$`), ` ```mermaid ` blocks and ` ```chart ` blocks (JSON spec) when useful. **No tools are registered** (no web search, no chart-data tool, see ADR 0003).
- **Demo mode**: the server replays a **scripted answer** token by token at a realistic, slightly jittery speed, through the same route and the same UI message stream format as Live mode, including tool-call, tool-result and source parts. Reviewers can run the demo without a key, and you can test rendering deterministically. Scripted answers live in `packages/shared/demo/`. Write **one per starter suggestion** (Phase 2.5, section 6), so between them they cover:
  - Arabic answer with a tool call, inline citations and a TypeScript code block.
  - English answer with KaTeX (inline + block) and a table.
  - Mixed Arabic paragraph containing English terms, numbers and a URL.
  - Answer with a Mermaid flowchart, and one with a chart block.

  Plus one **long answer** (≈ 3,000 tokens) for the bench page. A starter suggestion plays its own script. Free text plays the script whose keywords match best (or the next one in rotation), with a one-line note: "Demo mode: showing a sample answer. Connect a real AI to ask anything."

**Client**
- `useChat` from `@ai-sdk/react`. Render `message.parts` (text, tool-call, tool-result, source parts).
- Message list, user bubble, assistant message, stop button, regenerate, copy.
- Error state with retry; an aborted stream keeps its partial content.

Acceptance
- Sending a message streams an answer; Stop works mid-stream; a tool call shows its state before the answer starts.
- Works in Demo mode (the real-key check is in Phase 2.5).

---

### Phase 2.5 — Bring your own key (BYOK), model controls, errors (≈ 5–6 h)

The reviewer chats with a **real AI** using their own provider and key. A no-key demo mode stays available, because many reviewers won't paste a key into an unknown site, and the link must still work for them.

Lives in a new module: `modules/ai-settings/`.

**1. Welcome dialog (first visit)**
- shadcn `Dialog`, opens automatically when no settings are saved. Both languages, RTL-aware.
- Fields:
  1. **Provider** dropdown (`Select`): OpenAI, Anthropic, Google (start with these three; OpenRouter optional later).
  2. **API key** input (`type="password"`, show/hide toggle, `autoComplete="off"`), with a "Get a key" link to that provider's console.
- Clear notice under the inputs (an info `Alert`, translated):
  > "Your key is saved only in this browser (localStorage), for this demo. With each message it is sent to our server only to forward your request to the provider. It is never stored or logged. Use a key with a spending limit, and remove it when you're done."
- Buttons:
  - **Save and start**: first validates the key with a cheap test request (the provider's list-models endpoint, through `POST /api/validate-key`). Shows a spinner, then success or a clear error ("Invalid key", "No credit on this account"…). Saves only if valid.
  - **Try demo mode (no key)**: uses the Demo mode stream from Phase 2. A small "Demo mode" badge stays in the header with a "Connect a real AI" button.
- Validate input shape with Zod before the network call (e.g. key prefix and length per provider).

**2. Settings storage** (`ai-settings-store.ts`, Zustand + `persist` to localStorage)
- Shape: `{ provider, apiKey, model, effort, mode: "live" | "demo" }`, validated with Zod when read (corrupt or old data → reset and reopen the dialog).
- Versioned storage key (`sahm.ai-settings.v1`). Wrap reads/writes in try/catch (private mode, quota).
- Mobile: same store, but the key goes in `expo-secure-store`, not AsyncStorage.

**3. Change provider or key anytime**
- Settings button in the header (and in the composer's model menu) reopens the same dialog, prefilled, with the key masked (`sk-…a9F3`).
- "Remove key" button clears it and goes back to demo mode.
- Changing provider resets the model to that provider's default.

**4. Server side** (`app/api/chat/route.ts` → `modules/chat/services/chat-stream.service.ts`)
- The client sends `provider`, `model`, `effort` in the request body and the key in a header (`x-sahm-api-key`), all through `useChat`'s transport options. Validate everything with Zod.
- Build the model per request with the AI SDK factories: `createOpenAI({ apiKey })`, `createAnthropic({ apiKey })`, `createGoogleGenerativeAI({ apiKey })`. Check the current API before writing this.
- **Security rules:**
  - Never log the key, never put it in error messages, analytics or URLs. Redact it in any server log.
  - Only allow providers and models from an allowlist (`models.const.ts`). No custom base URL field (prevents the server being used to call arbitrary hosts).
  - Cap `maxOutputTokens` and the number of tool steps.
  - Strict Content-Security-Policy headers, because the key lives in localStorage (an XSS would expose it).

**5. Model and effort pickers in the composer**
- Under or beside the textarea: a compact **model** dropdown (models for the current provider) and an **effort** control (`Low / Medium / High`, segmented or dropdown).
- Curated model list per provider in `modules/ai-settings/constants/models.const.ts`: `{ id, label, supportsReasoning, supportsTools, contextWindow }`. **Look up current model IDs in each provider's docs** when building; don't trust memory. Optionally refresh the list from the models endpoint during key validation.
- Effort is shown only for reasoning models. Map it per provider in `effort-to-provider-options.util.ts` (e.g. OpenAI `reasoningEffort`, Anthropic thinking budget tokens, Google thinking budget). Verify the exact `providerOptions` names in the AI SDK docs.
- If the model streams reasoning, show a collapsible "Thinking…" block above the answer.
- Selection persists in the store.

**6. Starter suggestions above the textarea**
Chips shown in an empty chat (translated). Each one is written to show off a feature:
1. "Compare React Server Components and Client Components in a table, with a code example" → table + code
2. "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step" → KaTeX
3. "Draw a flowchart of how an LLM answer streams from server to browser" → Mermaid
4. "Show Egypt's population over the last 5 decades as a chart" → chart block
5. "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر" → tool call + citations, Arabic RTL
6. "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها" → mixed bidi text + code

The system prompt tells the model how to output Mermaid (` ```mermaid `), charts (` ```chart ` + JSON matching the Zod schema) and math (`$…$`, `$$…$$`), so the real model triggers the same renderers as demo mode.

**7. Professional error handling**
- Server: catch errors in the AI SDK stream (`onError` on the UI message stream response) and map them to a typed code. Never pass the raw provider message to the client (it can contain the key or internal details).
- `modules/chat/constants/chat-error-code.const.ts`:

| Code | Cause | What the user sees | Actions |
|---|---|---|---|
| `invalid_key` | 401 / 403 | "Your API key was rejected." | Change key |
| `insufficient_quota` | billing / quota errors | "This account has no credit left." | Change key / provider |
| `rate_limited` | 429 | "Too many requests. Retrying in Ns…" (countdown, auto-retry once with backoff) | Retry now |
| `model_not_found` | 404 / unknown model | "This model isn't available for your key." | Pick another model |
| `context_too_long` | input too large | "The conversation is too long for this model." | New chat / bigger model |
| `provider_unavailable` | 5xx / overloaded | "The provider is having trouble." | Retry / switch provider |
| `content_filtered` | safety block | "The provider declined this request." | Edit message |
| `network` | offline / fetch failed | "You're offline." (auto-detect `navigator.onLine`) | Retry when back online |
| `aborted` | user pressed Stop | Partial answer kept, small "Stopped" label | Regenerate |
| `unknown` | anything else | "Something went wrong." + short error ID | Retry |

- UI: an inline error card at the end of the thread (not just a toast), translated, with the action buttons above. The partial answer stays visible. The composer keeps the user's unsent text.
- Unit tests for the error mapper (each status → code) and for key redaction.

Acceptance
- First visit shows the dialog; a valid key starts a real chat that streams an answer and stops mid-stream; a wrong key shows "Invalid key" inside the dialog without saving.
- "Try demo mode" works with no key.
- Provider, key, model and effort can be changed at any time from the header or composer.
- Every error in the table can be triggered (use a fake key, a fake model ID, offline mode, Stop) and shows the right card and actions.
- The key never appears in server logs, network error bodies or the URL.

---

### Phase 3 — Streaming Markdown engine (≈ 8–10 h) ★ the centrepiece

Lives in `packages/markdown`. This phase carries the most weight in the interview, so write it yourself (don't just drop in a library) and document it.

**Design**
1. **Block splitting**: split the growing text into top-level blocks (paragraph, heading, list, code fence, math block, table, blockquote). Use `marked`'s lexer or a small custom splitter. Split **per text part**: when a tool call splits an answer's text, each stretch has its own blocks. The **live block** is the last block of the last text part while the answer is streaming; every other block is **final**. When the stream ends or is stopped, the live block becomes final (see ADR 0004).
2. **Memoization**: render each block as `<MemoBlock key={blockIndex} source={blockText} />` (index within its text part) wrapped in `React.memo` with a string-equality comparison. If re-lexing changes an earlier block, it renders again correctly; the bench page counts these extra renders. Final blocks don't re-render while text arrives; only the live block does.
3. **Incomplete-syntax repair** (`repairIncomplete(text)`), applied only to the live block:
   - Unclosed code fence → close it temporarily.
   - Unclosed `**`, `*`, `` ` ``, `~~` → close or hide the dangling marker.
   - Unclosed `$$` / `$` → render as plain text until closed (no KaTeX error flashes).
   - Half-written link `[text](htt` → render text only.
   - Half-written table row → hide until the row ends.
4. **Rendering pipeline per block**: `remark-parse` → `remark-gfm` → `remark-math` → `remark-rehype` → `rehype-katex` → React elements (`hast-util-to-jsx-runtime`). Map elements to custom components.
5. **Code blocks**: Shiki highlighting with a light and a dark theme. While a fence is still streaming, show plain monospaced text; highlight once it closes (or debounce). Header with language label, copy button and a button that wraps long lines. **Always `dir="ltr"`**, even inside Arabic messages.
6. **Mermaid**: lazy-load (`next/dynamic`, client only). Render only after the fence closes. Show a skeleton with the same height while waiting. Catch syntax errors → fall back to the code view.
7. **Charts**: ` ```chart ` fence containing JSON validated by a Zod schema (`{ type: "bar" | "line", data, xKey, series }`). Render with Recharts after the fence closes; invalid JSON → code view.
8. **Citations**: a custom remark plugin turns `[n]` into a small source chip (hover card on web with title, domain, snippet) **only if source n exists**; otherwise it stays plain text. `n` is the 1-based position in the answer's combined, de-duplicated source list, in arrival order. Reference-link definitions (`[1]: url`) are not supported. A sources row appears under the answer. Citations only occur in Demo mode.
9. **Layout stability**: reserve space (min-heights / skeletons) for Mermaid, charts and KaTeX blocks to avoid layout shift.
10. **Package boundary** (ADR 0005): `packages/markdown` exports the pure-TS core (`splitBlocks`, `repairIncomplete`, chart schema, citation plugin) and a React DOM renderer that takes a `components` map. Shiki, Mermaid, Recharts and the source chip live in `apps/web` and are passed in; the package never imports Next.js.
11. **Only the streaming Answer re-renders**: while text arrives, the chat screen, the Conversation list and every other Message stay untouched. Keep the streaming text out of state they read.
12. **Parse cache**: keep the parsed result of Final blocks in a size-limited cache outside React, keyed by their source text, so an Answer that scrolls out of view and back (Phase 4's virtualised history) isn't parsed again. The Live block is never cached.
13. **Tables**: a copy button that puts the table on the clipboard as Markdown.
14. **The person's own Messages** render as Markdown too, through the same engine, because the Phase 4 composer lets them write it. No citations, and raw HTML shows as text.

**Tests (Vitest)**
- `splitBlocks`: correct splitting for each block type; stable keys as text grows.
- `repairIncomplete`: table-driven tests for every unclosed case above.
- Render test: feed a 2,000-token answer one token at a time; assert finished blocks render exactly once (count with a render spy or the React Profiler `onRender`).
- Chart schema: valid and invalid specs.
- Isolation: while an Answer streams, the other Messages and the composer render zero times.
- Parse cache: an Answer removed and shown again isn't parsed again, and the cache stays within its limit.

**Performance proof**
- Add a `/[locale]/bench` page that streams the long scripted answer at high speed and shows: total renders, renders per block, average commit time (React `<Profiler>`), dropped frames.
- Record numbers for **naive** (re-render whole message every token) vs **memoized**. Put them in the README as a small table.

Acceptance
- No flicker, no KaTeX/Mermaid error flashes, no layout jumps while streaming the 5 scripted answers.
- Only the last block re-renders during streaming (proved by the test and the bench page).
- An Answer scrolled out of view and back isn't parsed again.
- A table copies as Markdown, and long code lines can be wrapped.

---

### Phase 4 — Chat UX: scroll, virtualisation, composer (≈ 12–15 h)

Many of these features come from T3 Code; how it builds them is in `docs/research/t3code-chat.md`.

**Follow-scroll**
- Auto-scroll while streaming until **the person scrolls away themselves** (wheel, touch, keys or scrollbar). Then stop following and show a "↓ New content" button. Resume when they return to the bottom or press the button.
- Don't decide by scroll position alone: text that grows can look like the person left the bottom, and following would stop for no reason.
- Use `ResizeObserver` on the last message (not on every token).

**Virtualised history**
- `@tanstack/react-virtual` with dynamic measurement for variable-height messages. Keep the streaming message outside the virtualiser (or always mounted) so measuring doesn't fight streaming.
- Seed a "long conversation" fixture (≈ 200 messages) to demo smooth scrolling.

**Composer**
- **Live Markdown**: a Tiptap editor (ADR 0008) that styles Markdown as it's typed: bold, italic, strikethrough, inline code, links, headings, lists, quotes and code blocks. The raw markers show while the cursor is inside them. What's sent is plain Markdown text, character for character what was typed. Pasting keeps only the text. Load the editor without delaying the first paint, and show a plain box until it's ready.
- Grows with its text, up to a limit, then scrolls. Each paragraph gets its own direction; code is always LTR.
- Enter to send, Shift+Enter for a new line, also inside lists and code blocks. On a touch screen (`pointer: coarse`), Enter adds a line and only the button sends, because most on-screen keyboards have no Shift+Enter. Respect IME composition: ignore Enter when `isComposing` is true **or `keyCode` is 229**, because Safari can report the Enter that confirms a word with `isComposing` false.
- While an Answer streams, the button is Stop when the composer is empty and Queue when it holds text, with Stop still in reach.
- Clicking Stop twice never presses the button that replaces it: ignore clicks there for half a second.
- **Prompt history**: Up in an empty composer brings back the Conversation's earlier user Messages, newest first; Down goes forward and back to empty. Neither does anything during IME composition.
- Mobile web: stays above the on-screen keyboard (`visualViewport` / `interactive-widget=resizes-content`), large touch targets. On a small screen an empty composer shrinks to one line until it's tapped.
- Starter suggestion chips above the textarea and the model/effort pickers (defined in Phase 2.5).

**Queued messages**
- Sending while an Answer streams adds a **Queued message** instead of being blocked (this replaces the Phase 2 rule that Enter waits). Queued messages show above the composer, in order, each with Edit and Remove.
- When the Answer finishes, the first one is sent by itself, with the Model and Effort chosen at that moment.
- Stop, or an Answer that fails, pauses the queue. A Send button resumes it; nothing is lost.
- The queue lives in memory, so a reload clears it. Starting a new Conversation clears it too.

**Edit and resend**
- Each of the person's Messages has an Edit button. It puts the text back in the composer, with Cancel. Sending replaces that Message and removes everything after it; cancelling changes nothing and restores what was in the composer.
- Hidden while an Answer streams.

**Long Messages**
- A long Message from the person folds to a few lines behind "Show full message", when that hides at least half of it. Answers never fold.

**Find in Conversation**
- Ctrl/Cmd+F opens a find bar in the chat, because the browser's own find misses Messages the virtualised list hasn't drawn. A button in the header opens it too.
- Searches every Message's text, shows "3 of 12", highlights matches (CSS Custom Highlight API), and moves with Enter, Shift+Enter or buttons. Opens a folded Message that holds a match. Esc closes it and returns focus.
- Arabic search ignores diacritics, tatweel and the different forms of alef. Case doesn't matter in English.

**Tool-call card**
- States: `pending` (shimmer + "Searching for …"), `done` (collapsed "Searched 5 sources", expandable list), `error`.
- Animate with `motion`; respect `prefers-reduced-motion`.

Acceptance
- Scrolling up mid-stream doesn't get yanked back, and following never stops unless the person scrolls. 200-message history scrolls smoothly.
- The composer works with keyboard, touch and Arabic IME (Safari included), styles Markdown as it's typed in both languages, and sends exactly what was typed.
- Messages queued mid-stream are sent in order, can be edited and removed, and wait after Stop or an error.
- Editing an earlier Message continues from there; Up recalls earlier prompts; a double-click on Stop does nothing more.
- Find reaches a Message that is off screen, and finds Arabic text typed with or without diacritics.

---

### Phase 4.5 — shadcn components (≈ 6–8 h)

Replace today's hand-built components with shadcn's (ADR 0009), so the UI is easier to build and change, and so Phases 5 and 6 start from it. People see the same features; small changes to the look are fine where shadcn's is as good.

**Set up**
- Make shadcn's CLI output work with as few edits as possible. Today two rules get in the way; the spec settles both before any component is replaced:
  - Lint bans values in brackets (`max-w-[80%]`), which most shadcn components use. Suggested: allow them in `common/components/ui/` only, and still ban raw colors there.
  - The spacing tokens `xs`–`3xl` replace Tailwind's widths of the same names, so shadcn's `max-w-sm` comes out 8px wide. Suggested: give `max-w-*` its usual widths back.
- Add `DirectionProvider`, so menus and arrow keys follow the UI locale's direction.
- A lint rule that rejects plain `<button>`, `<input>`, `<textarea>`, `<select>`, `<label>` and `<table>`, and imports from `radix-ui`, outside `common/components/ui/`.

**Replace**

| Today | shadcn |
|---|---|
| Cut-down `button`, `dialog`, `dropdown-menu` | The full versions |
| API key form, provider field | `field`, `input-group`, `native-select` |
| Model and effort picker triggers, starter suggestions, composer buttons | `button`, with `tooltip` on icon-only ones |
| Composer frame, its plain box, find bar | `input-group`, `textarea` |
| Message bubbles | `message`, `bubble` |
| Reasoning, Tool call card, folded Messages | `trace`, `collapsible` |
| Source chip, sources list, queued Messages | `hover-card`, `item` |
| Error cards | `alert` |
| Demo mode badge | `badge` |
| Code block's frame and header | `code-block` (Shiki stays) |
| Tables in Answers and on the bench page | `table` |
| Charts | `chart` (Recharts stays) |
| Diagram and chart placeholders | `skeleton` |

**Stays ours:** the Markdown engine, the Tiptap editor, the virtualised history, follow-scroll, find's search and highlights, Mermaid. shadcn's `message-scroller` keeps every Message on the page, so it doesn't replace the virtualised history.

Acceptance
- No plain control or direct Radix import is left outside `common/components/ui/`, and lint keeps it so.
- Every Phase 2–4 behaviour still works: the unit and Playwright tests pass, changed only where the markup they look for changed.
- `/en` and `/ar`, 1440px and 390px, light and dark look right, with no script policy violations. Touch targets are at least 44px.
- The bench page's numbers are no worse than before.
- Adding a shadcn component Sahm doesn't have yet takes one command, and it shows in the brand's colors and fonts.

---

### Phase 5 — Arabic / English & RTL (≈ 4–6 h)

- `next-intl` with locale-prefixed routes `/ar/...` and `/en/...`; `<html lang dir>` set from the locale in the `[locale]` layout. Language switcher in the header that preserves the current chat.
- All UI strings in `packages/i18n/{en,ar}.json`, with typed keys. Use ICU plurals (Arabic has 6 plural forms: test with 0, 1, 2, 3, 11, 100).
- **Use only logical Tailwind utilities**: `ms-/me-`, `ps-/pe-`, `start-/end-`, `text-start`, `border-s`. Add an ESLint rule or grep check in CI that bans `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right` in `apps/web`.
- Directional icons (arrows, send, back) mirror in RTL (`rtl:-scale-x-100`); non-directional icons don't.
- **Direction by majority**: text takes the direction most of its words have, so an Arabic Answer that opens with "React" still reads right to left. This replaces the first-strong-character rule (`dir="auto"`). A `detectDir` util in `packages/shared` counts Arabic and Latin words, ignoring code, URLs, math and citations; a tie goes to the first strong character, and text with no letters follows the text before it.
  - Each Block of an Answer gets its own direction, and so does each paragraph in the composer. `lang` always goes with it (see `DECISIONS.md`).
  - A Live block must not flip back and forth as words arrive. Settle how in the spec; for example, it starts in the direction of the text before it and changes at most once.
  - Update **Message direction** in `GLOSSARY.md` and the `dir="auto"` rules in `DESIGN.md` in the same PR.
- Isolate mixed fragments: inline code, URLs, numbers and citations use `<bdi>` / `unicode-bidi: isolate`.
- Code blocks, KaTeX, Mermaid and charts are always LTR.
- Fonts come from `DESIGN.md` typography tokens (Arabic and Latin families) and load via `next/font`. Apply the `-ar` typography tokens when `dir="rtl"`.
- Numbers: decide Western vs Arabic-Indic digits per locale (`Intl.NumberFormat`) and note it in `DECISIONS.md`.

Tests
- `detectDir` unit tests (Arabic, English, mixed, Arabic that opens with an English term, starting with a number or punctuation, no letters).
- Playwright screenshots of the same conversation in `/ar` and `/en`, in both browsers (saved to `apps/web/e2e-screenshots/`, not committed).

Acceptance
- Switching language flips the layout with no broken spacing; the mixed Scripted answers ("React 19 features" and "reverse mixed text") render correctly in both UI directions.
- An Arabic paragraph that opens with an English term reads right to left, in an Answer and in the composer, and no Block flips back and forth while it streams.

---

### Phase 5.5 — Calm but alive: motion and the Mascot (≈ 10–14 h)

Spec: #100. Why: ADR 0011.

- **Motion tokens.** `DESIGN.md` gets a Motion section (micro about 150ms, enter 250–400ms, hero up to about 900ms, plus easings and springs, and when each applies). It replaces the `<= 200ms` rule. `pnpm brand:build` emits the tokens for web and React Native. A lint rule rejects raw durations and easings in `apps/*`.
- **One UI motion library.** `motion` is the only library for UI motion; Rive is allowed for the Mascot only. No GSAP, no smooth-scroll library, no WebGL.
- **Arabic motion rules.** Split text by word, never by letter. Staggers and slides start from inline-start and mirror in RTL. Never animate `letter-spacing` on Arabic.
- **`alive-ui` skill** in `.claude/skills/`, in our own words: the quality bar (reduced motion renders final states, a complete first frame, additive pointer effects, cleanup), the rejected patterns, the Arabic rules and a direction brief. The UI agent reads it with `DESIGN.md`.
- **Mascot** (a hoopoe carrying an arrow), built in Rive. It sits on the composer's top edge at inline-end, about 56px, and reacts to: idle and sleep, focus, typing (eyes follow the caret at the typing pace), writing direction, a pause, send (shoots the arrow), a pending Tool call (looks around), a streaming Answer (reads and nods), an error or Stop (a little sad) and a UI locale switch (flies to the other side). It reads signals only, never the text. Contract first: its state-machine inputs are specced and the code runs on a placeholder (a `motion` stand-in with the same contract) until the real `.riv` is drawn. The placeholder may live on the integration branch but is replaced before the phase merges to `master`. On by default, with a settings toggle, a still pose under reduced motion, `aria-hidden`, and hidden while the phone composer is collapsed.
- **Hero.** In an empty Conversation the hoopoe is large above the greeting, and the Starter suggestions reveal one by one. On the first send it flies down to the composer.
- **Prototype first.** The signature moments (hero, language switch, send turning into Stop, streaming caret, Mascot reactions) are prototyped and chosen before they're built.
- No sound on the web.

Tests
- Playwright under `prefers-reduced-motion: reduce`: the hero, new Messages and the Mascot show their final state at once.
- A render-count test: typing doesn't re-render the composer because of the Mascot.
- The Rive runtime is not in the initial JS.
- Unit tests for the motion lint rule.

Acceptance
- The empty Conversation opens with the hero entrance, and the Mascot reacts to every state listed above (placeholder art until the Rive swap ticket, which lands before the phase merges to `master`).
- Reduced motion shows final states with no animation.
- Lighthouse performance on `/en/chat` and `/ar/chat` doesn't drop below its score before this phase.

---

### Phase 6 — Polish, a11y, deploy (≈ 6–8 h)

- Light/dark theme (shadcn), smooth message enter animation, skeletons.
- Accessibility: message list as `role="log"` with `aria-live="polite"` (announce once a message completes, not every token; read with that Answer's `lang`, so Arabic is spoken as Arabic), focus management after send, visible focus rings, keyboard shortcuts (`/` focus composer, `Esc` stop). Run axe in a Playwright test.
- Sidebar with conversation history, new chat, rename, pin (pinned ones stay on top) and delete with a five-second Undo. Opens as a Sheet on small screens. A Conversation is called "New conversation" with its date until the person renames it.
- **Conversations are saved in IndexedDB** through TanStack Query, because localStorage holds only about 5 MB and blocks the page while it writes. AI settings stay in localStorage. If the browser blocks storage, the chat works in memory.
- **Drafts**: each Conversation keeps its own unsent text, also after a reload.
- **Reading position**: each Conversation reopens where the person left it. One left at the bottom reopens at the bottom.
- **Message times**: a time under each Message, with the date when it isn't today, written for the UI locale.
- Optional auth stub: a "Sign in" dialog showing Google / passkey / email-code buttons with a "demo only" note. No guest message counter (see ADR 0002).
- Lighthouse pass on `/en/chat` and `/ar/chat`.
- Deploy to Vercel. No server-side API key is needed: visitors either bring their own key (Phase 2.5) or use demo mode, so the demo costs you nothing.

Acceptance
- Public URL works on desktop and phone; Lighthouse accessibility ≥ 95.
- After a reload, every Conversation is there with its unsent text and reading position. A deleted one can be brought back with Undo, and pinned ones stay on top.
- A screen reader hears each finished Answer once, in the right language.

---

### Phase 7 — Expo mobile app (bonus, ≈ 6–8 h)

Only start this after Phases 1–6 are deployed.

- `apps/mobile`: Expo SDK 58, Expo Router, TypeScript strict. Reuse `packages/shared` (types, Zod schemas, scripted answers, `detectDir`) and `packages/i18n` (via `i18next`).
- Chat screen using AI SDK `useChat` with `expo/fetch` for streaming, pointed at the deployed web API.
- Markdown on native: render with a native renderer mapped from the same block splitter (`packages/markdown` core is pure TS). Paragraphs, lists, headings, inline code, code blocks (monospace, horizontal scroll) are enough. Math/Mermaid/charts can show a "View on web" fallback. Mention this as a deliberate scope cut.
- Native touches: Reanimated typing indicator, `expo-haptics` light impact on send and on stream end, `@gorhom/bottom-sheet` for sources, swipe-back navigation, keyboard handling (`react-native-keyboard-controller` or `KeyboardAvoidingView`).
- RTL: `I18nManager.forceRTL` with a restart prompt when switching to Arabic; use `start/end` style props.
- Composer: a plain text input, with no live Markdown. The on-screen Return key adds a line, and only the button sends.
- All styles come from `@sahm/brand` `tokens.ts` / `components.ts`. No raw values in StyleSheets.
- Record a 20-second screen capture on a real device (or simulator) for the README.

Acceptance
- The app streams a scripted answer on iOS or Android, flips to Arabic RTL, and haptics/sheet work. Return adds a line instead of sending.

---

## 5. README.md outline (write it last, keep it scannable)

1. One-line pitch + **live link** + 30-second GIF (web) + 20-second clip (mobile).
2. "What to look at" — 5 bullets pointing to the exact files: block memoization, incomplete-syntax repair, follow-scroll, RTL handling, tool-call states.
3. Architecture diagram (Mermaid): client `useChat` → route handler → `streamText` + tools → UI message parts → block splitter → memoized renderers.
4. Performance table: naive vs memoized (renders, commit time, dropped frames) + how to reproduce on `/bench`.
5. Brand system: `DESIGN.md` → `pnpm brand:build` → Tailwind theme, shadcn variables, RN tokens. Include the before/after rebrand GIF and a link to `/brand`.
6. RTL notes: logical properties, `dir="auto"`, isolation, LTR islands for code/math.
7. Run locally: `pnpm i && pnpm dev` (works without an API key in Demo mode).
8. Testing: what's covered, `pnpm test`.
9. Trade-offs and next steps: better-auth (Google, passkeys, email codes), Drizzle + Postgres persistence, Cloudflare Workers, native math rendering, EAS Build, web search with real citations in Live mode, rate limiting and guest limits. Link `docs/adr/`.

---

## 6. Schedule

| Day | Work |
|---|---|
| 1 | Phase 1 + Phase 1.5 (brand system) |
| 2 | Phase 2 + Phase 2.5 (real AI with BYOK, model controls, errors) |
| 3 | Phase 3 (Markdown engine + tests + bench page) |
| 4–5 | Phase 4 (scroll, composer, queue, find) |
| 6 | Phase 4.5 (shadcn components) |
| 7 | Phase 5 + start of Phase 6 |
| 8 | Phase 6, deploy, README, GIF → **apply** |
| 9–10 (optional) | Phase 7 Expo app → send a follow-up email with the mobile clip |

If time is short, deploy after Day 3 (chat + BYOK + Markdown engine already impress) and apply, then keep pushing improvements to the same link.

---

## 7. Final checklist before sending the application

- [ ] Live URL works in `/ar` and `/en`, on desktop and phone, without login or API key.
- [ ] GIF at the top of the README.
- [ ] `DESIGN.md` lints clean; `/brand` page is live; rebrand GIF in the README.
- [ ] Every feature lives in `modules/` with an `index.ts`; naming lint passes with zero warnings.
- [ ] CI green; `pnpm typecheck`, `lint`, `test` all pass.
- [ ] Commit history is small, clear commits (no "wip", no giant dumps).
- [ ] No secrets in the repo; `.env.example` present.
- [ ] `docs/adr/` explains the main trade-offs; `DECISIONS.md` holds the small ones.
- [ ] Email: first line = live link + "a small version of your chat experience in Arabic and English", then 3 bullets on what it shows, then CV and GitHub.
