# Feature Modules with a single Public API, enforced by ESLint

Each app is split into **Modules** under `modules/`, and other code may import a Module only through its `index.ts` (its **Public API**). Dependencies point one way: `app/` → `modules/` → `common/` → `packages/*`. Next.js `app/` files only route. File naming (kebab-case plus fixed suffixes) and the import boundaries are enforced by lint, not by convention, so `MessageCard.tsx` or a deep import into another Module fails `pnpm lint`.

## Consequences

- The linter is ESLint (flat config) with Prettier. Biome was rejected because it has no equivalent of `eslint-plugin-check-file` or `@typescript-eslint/naming-convention`, which these rules need.
- The import boundaries are two rules of our own in the shared config, `modules/public-api` and `modules/dependency-direction`, not `eslint-plugin-boundaries` ([why](../../DECISIONS.md#our-own-rules-for-module-boundaries)).
- New Modules start from `pnpm gen:module <name>` so they begin with the right shape.
