# `packages/markdown` is a pure-TS core plus a renderer with injected components

`packages/markdown` exports a framework-free core (`splitBlocks`, `repairIncomplete`, the chart schema, the citation plugin) and a React DOM renderer that takes a `components` map. Heavy or app-specific renderers (Shiki, Mermaid, Recharts, the source chip) live in `apps/web` and are passed in, so the package never imports Next.js (`next/dynamic`) or a highlighter. The mobile app uses only the core and maps Blocks to its own native components.

## Considered Options

- **Everything, including Shiki and Mermaid, inside the package**: rejected; it would tie the package to Next.js and React DOM, which mobile cannot use, and pull heavy libraries into every consumer.
