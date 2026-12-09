# `DESIGN.md` is the single source of the brand; apps use only generated tokens

All visual values (colors, type, radius, spacing, component styles) are defined once as **Brand tokens** in `DESIGN.md` (Google Labs `design.md` format). `pnpm brand:build` turns it into the Tailwind theme, shadcn variables, DTCG JSON and typed React Native tokens. `apps/*` may never contain a raw color, font, radius or spacing value, and CI enforces this. A rebrand then means editing one file and running one command on web and mobile alike, and AI agents read the same file.

## Consequences

- The `design.md` format and CLI are still alpha, so the package version is pinned.
- React Native does not support `oklch()`, so the build converts colors to hex and `rem` to pixel numbers for mobile.
- Generated files carry a "do not edit" header; changing them by hand is always wrong.
