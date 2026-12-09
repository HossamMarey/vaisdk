Big, hard-to-reverse decisions are ADRs in [`docs/adr/`](docs/adr/). This file logs the small ones.

## TypeScript 6.0, not 7.0

- **Decision:** pin TypeScript to `~6.0.3`.
- **Why:** TypeScript 7.0 is the latest release, but `typescript-eslint` 8.75 only supports `<6.1.0`, and the lint gate depends on it.
- **Alternatives:** TypeScript 7 for type checking next to 6 for linting; rejected, two compilers can disagree.

## Next.js agent files turned off

- **Decision:** set `agentRules: false` and `experimental.agentUpgrade: false` in the web app's Next.js config.
- **Why:** Next.js 16.5 otherwise writes an `AGENTS.md` into the app on every `next dev`, and `CLAUDE.md` is the one source of agent instructions.
- **Alternatives:** commit the generated file; rejected, a second instruction file that rewrites itself.

## `eslint-plugin-import-x` for import order

- **Decision:** use `eslint-plugin-import-x`, registered as `import` so the rule is still `import/order`. Node built-ins get their own group ahead of other external imports.
- **Why:** the repo is on ESLint 10, which `eslint-plugin-import` doesn't declare support for; `eslint-plugin-import-x` does.
- **Alternatives:** `eslint-plugin-import` with a peer dependency override; rejected, untested on ESLint 10.

## How the naming table is enforced

- **Decision:** lint tells a file's or identifier's kind from where it is:
  - A file's suffix is required by its folder (`hooks/` holds `use-*`, `services/` holds `*.service.ts`, `*.interface.ts` or `*.schema.ts`, and so on), and near-miss suffixes such as `*.store.ts` are rejected everywhere. Folders inside `app/` get no suffix rules.
  - Every interface in a `.tsx` file must end in `Props`, except in `*-provider.tsx`, `*-context.tsx` and tests.
  - UPPER_SNAKE_CASE is required for top-level values in `*.const.ts` files only.
- **Why:** a lint rule can't tell that a function is a service, an interface is a component's props, or a value is meant as a constant.
- **Alternatives:** require UPPER_SNAKE_CASE for every top-level string or number; rejected, it also catches computed values and Next.js route options such as `revalidate`.

## TypeScript files are linted with type information

- **Decision:** turn on `projectService` for `apps/` and `packages/`. The lint-gate tests give the parser an in-memory TypeScript program instead, because their file paths don't exist on disk.
- **Why:** the `is`/`has`/`should`/`can` rule has to know which names are booleans.
- **Alternatives:** match only `: boolean` annotations and `true`/`false` literals with a syntax rule; rejected, it misses inferred booleans.
