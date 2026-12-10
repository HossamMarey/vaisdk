Big, hard-to-reverse decisions are ADRs in [`docs/adr/`](docs/adr/). This file logs the small ones.

## TypeScript 6.0, not 7.0

- **Decision:** pin TypeScript to `~6.0.3`.
- **Why:** TypeScript 7.0 is the latest release, but `typescript-eslint` 8.75 only supports `<6.1.0`, and the lint gate depends on it.
- **Alternatives:** TypeScript 7 for type checking next to 6 for linting; rejected, two compilers can disagree.

## Next.js agent files turned off

- **Decision:** set `agentRules: false` and `experimental.agentUpgrade: false` in the web app's Next.js config.
- **Why:** Next.js 16.5 otherwise writes an `AGENTS.md` into the app on every `next dev`, and `CLAUDE.md` is the one source of agent instructions.
- **Alternatives:** commit the generated file; rejected, a second instruction file that rewrites itself.

## Brand build runs on Node's own TypeScript support

- **Decision:** `pnpm brand:build` is `node packages/brand/scripts/build.ts`, so `@sahm/brand` imports its files with their `.ts` extension.
- **Why:** Node 24 runs TypeScript without a loader, so the build that `predev` and `prebuild` depend on needs no extra tool.
- **Alternatives:** `tsx`; rejected, a dependency for something Node already does.

## A missing Brand token fails the brand build

- **Decision:** the brand build adds an error for every Brand token the shadcn variables need and `DESIGN.md` lacks, light or `-dark`.
- **Why:** the design.md linter accepts such a file (even unparsable front matter is only a warning), and the output would hold `undefined` colors.
- **Alternatives:** fall back to shadcn's default colors; rejected, the app would silently go off-brand.

## shadcn's Button without its arbitrary values

- **Decision:** the copied Button drops or replaces every bracketed class from shadcn's `radix-nova` version.
- **Why:** apps may use only Brand tokens, so the lint gate bans arbitrary values in `apps/*`.
- **Alternatives:** exempt `common/components/ui/` from the rule; rejected, a hole exactly where most styling lives.

## Generated tokens have their own entry points

- **Decision:** apps import `@sahm/brand/tokens`, `@sahm/brand/components` and `@sahm/brand/tokens.json`; the root `@sahm/brand` stays the brand build itself.
- **Why:** the root export pulls in the design.md linter and imports its files with `.ts` extensions, while the generated files import nothing.
- **Alternatives:** re-export the tokens from the root, as plan.md sketches; rejected, an app would need `allowImportingTsExtensions` and a built `dist/` would be needed to run the brand build.

## A size without a pixel value fails the brand build

- **Decision:** a spacing, radius or type size that is not `px` or `rem` (or `em` next to a font size) is an error. Component sizes such as `100%` pass through as written.
- **Why:** the React Native tokens hold pixel numbers only.
- **Alternatives:** leave the token out of `tokens.ts`; rejected, mobile would silently lack a Brand token the web has.
