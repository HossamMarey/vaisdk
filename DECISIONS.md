Big, hard-to-reverse decisions are ADRs in [`docs/adr/`](docs/adr/). This file logs the small ones.

## TypeScript 6.0, not 7.0

- **Decision:** pin TypeScript to `~6.0.3`.
- **Why:** TypeScript 7.0 is the latest release, but `typescript-eslint` 8.75 only supports `<6.1.0`, and the lint gate depends on it.
- **Alternatives:** TypeScript 7 for type checking next to 6 for linting; rejected, two compilers can disagree.

## Next.js agent files turned off

- **Decision:** set `agentRules: false` and `experimental.agentUpgrade: false` in the web app's Next.js config.
- **Why:** Next.js 16.5 otherwise writes an `AGENTS.md` into the app on every `next dev`, and `CLAUDE.md` is the one source of agent instructions.
- **Alternatives:** commit the generated file; rejected, a second instruction file that rewrites itself.

## CI fails a `DESIGN.md` with no readable tokens

- **Decision:** the CI lint step fails when design.md reports an error, and also when it reads no tokens at all.
- **Why:** design.md 0.4.0 reports a YAML syntax error as a warning and exits 0, so a file that lost every **Brand token** would otherwise merge.
- **Alternatives:** fail on any warning; rejected, today's `DESIGN.md` has 23 expected `orphaned-tokens` warnings.
