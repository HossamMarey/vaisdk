Big, hard-to-reverse decisions are ADRs in [`docs/adr/`](docs/adr/). This file logs the small ones.

## TypeScript 6.0, not 7.0

- **Decision:** pin TypeScript to `~6.0.3`.
- **Why:** TypeScript 7.0 is the latest release, but `typescript-eslint` 8.75 only supports `<6.1.0`, and the lint gate depends on it.
- **Alternatives:** TypeScript 7 for type checking next to 6 for linting; rejected, two compilers can disagree.
