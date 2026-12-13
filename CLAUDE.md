# Sahm

A bilingual (Arabic/English) AI chat demo whose answers stream in as rich Markdown, built as a pnpm monorepo with a Next.js web app and an Expo mobile app.

## Read before you work

- **`plan.md`**: the build plan. Work phase by phase, in order; a phase is done when its Acceptance list passes.
- **`plan.md` section 3**: structure, naming and code rules. Read it before you create, name or move any file.
- **`GLOSSARY.md`**: the domain words. Name code, tickets, commits and docs with its terms.
- **`docs/adr/`**: the big decisions and why. Read the ones that touch your area before changing it. Record a new hard-to-reverse decision as the next ADR; log small ones in `DECISIONS.md`.
- **`DESIGN.md`**: the brand. Read it before any UI change.

## Commands

Root scripts, created in Phase 1:

- `pnpm dev`: run the web app
- `pnpm typecheck`, `pnpm lint`, `pnpm test`: type, lint and unit checks; see **Checks** for when each runs
- `pnpm verify`: the local CI, every check in order (see **Checks**)
- `pnpm test:browser`: build the web app and run its Playwright tests (`apps/web/e2e/`) in Chromium and WebKit; once per machine, first `pnpm --filter @sahm/web exec playwright install chromium webkit`
- `pnpm gen:module <name>`: start every new feature Module
- `pnpm brand:build`: regenerate brand tokens after editing `DESIGN.md`

## Checks

Checks run on this machine; GitHub CI is disabled (the free plan is too slow to gate work). `pnpm verify` is the local CI: brand build, typecheck, lint, `pnpm test` and `pnpm test:browser`, stopping at the first failure. Run the smallest check that proves a change, and the full gate only at the points below.

| Who | When | Runs |
| --- | --- | --- |
| Implementer | before each commit | `pnpm typecheck`, `pnpm lint`, `pnpm vitest related --run <changed files>` |
| Implementer | once, before reporting done | `pnpm test`, plus each e2e spec the ticket adds or changes, in one browser: `pnpm build`, then `pnpm --filter @sahm/web exec playwright test e2e/<name>.e2e.ts --project=chromium` |
| Merger | after each merge | `pnpm typecheck`, `pnpm lint`; also `pnpm test` unless the merged tree equals the tested branch (`git diff --stat <branch> HEAD` is empty) |
| Orchestrator | once, before the PR goes ready (after the review fixes) | `pnpm verify` on the integration branch |

- **One browser suite at a time.** Only one `pnpm test:browser` or `pnpm verify` runs on the machine at once; parallel suites slow every page until tests time out, and two `next build`s in one worktree corrupt `.next`.
- **Flaky tests.** A test that fails and then passes alone with no change is flaky. Rerun only that test (`pnpm vitest run <file> -t "<name>"` or `playwright test <file> -g "<name>"`), name it in your report, and file an issue. Never rerun a whole suite to clear a flake.
- **Static checks first.** When a class of bug slips past the checks, add a lint rule or a type for it in the same PR, or file an issue when it needs a new dependency.

## Hard rules

**Every change goes through a ticket and a PR.** Start from a GitHub issue (create one if none exists), work on a branch off `master`, and land it through a PR whose body says `Closes #<n>`. Write the PR body with the `pr` skill. Commits are small and use Conventional Commits.

**Module Public API.** Code outside a Module imports it only through its `index.ts` (`@/modules/chat`). When two Modules need the same thing, move it to `common/` or a `packages/*` workspace. Dependencies point one way: `app/` → `modules/` → `common/` → `packages/*`.

**Brand tokens only.** Every color, font, radius and spacing value in `apps/*` comes from the generated Brand tokens (`@sahm/brand`). To change the look, edit `DESIGN.md` and run `pnpm brand:build`; the files in `packages/brand/dist/` are generated output.

**shadcn first.** Build web UI from shadcn components (ADR 0009). Before you write a component, search shadcn with the `shadcn` MCP server, or with `pnpm dlx shadcn@latest search @shadcn -q "<word>"`. If it has one, add it from `apps/web` with `pnpm dlx shadcn@latest add <name>` and compose it. Build your own only when nothing there fits, and say in the PR what you searched for. This covers plain elements too: use `Button`, `Input` and `Table`, not `<button>`, `<input>` and `<table>`. Lint enforces it: `<button>`, `<input>`, `<textarea>`, `<select>`, `<label>`, `<table>` and imports from `radix-ui` fail in `apps/web` outside `common/components/ui/` and tests, and the message names the component to use. Inside `common/components/ui/` (shadcn's copies) bracketed sizes and any names are allowed; raw colors never are.

## Subagents

When work is delegated (for example by `/implement-spec`), pick the child agent by the kind of work:

| Work | Provider | Model | Setting |
| --- | --- | --- | --- |
| UI design: pages, components, layout, visual styling (read `DESIGN.md`, the `alive-ui` skill and the `gemini-frontend-design` skill) | Antigravity, instance "mando mando" (`antigravity_antigravity_2`) | `gemini-4-neon` | `thought_level: medium` |
| Critique: code review, spec review, plan review | Codex (`codex`) | `gpt-6.1-terra` | `reasoningEffort: medium` |
| Everything else: implementation, merging, debugging, exploration, fixes | Claude (`claudeAgent`) | `claude-sonnet-5-5` | `effort: high` |

- A ticket that mixes UI with logic goes to the UI agent when the UI is the main deliverable; otherwise to the default agent.
- Critique agents read `.claude/skills/code-review/SKILL.md` themselves when they can't call skills.
- If a listed provider or model is unavailable, stop and ask; don't swap in another one.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues on `HossamMarey/vaisdk`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
