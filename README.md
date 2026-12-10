# Sahm

A bilingual (Arabic and English) AI chat whose Answers stream in as rich Markdown: tables, highlighted code, math, diagrams, charts and cited sources.

## Run it

With Node 24 and pnpm:

```sh
pnpm install
pnpm dev
```

Open <http://localhost:3000/en> or <http://localhost:3000/ar>. Demo mode needs no API key.

## Rendering performance

A streaming Answer is split into top-level Blocks, and only the last one renders as text arrives ([ADR 0004](docs/adr/0004-hand-written-streaming-markdown-engine.md)). The bench page at `/en/bench` streams one long Answer (2,642 tokens, 63 Blocks) two ways, with the same components and the same tokens:

- **Naive:** the whole Message is parsed and rendered again for each token.
- **Memoized:** the chat's own engine.

| Measure                          |  Naive | Memoized |
| -------------------------------- | -----: | -------: |
| Block renders                    | 85,260 |    2,705 |
| Extra renders of earlier Blocks  | 82,555 |        0 |
| Average commit time              | 7.7 ms |  0.56 ms |
| Dropped frames (at 60 a second)  |    793 |       23 |
| Time to stream the whole Answer  | 26.0 s |   12.1 s |

Each figure is the median of three runs (memoized dropped between 4 and 24 frames), measured on 10 December 2026 in a production build with React's profiler on: Chrome 158 in a 1440 × 900 window, on a laptop with an AMD Ryzen 7 4800H, 32 GB of RAM, a 60 Hz screen and Windows 11.

Every run starts the same way: a freshly loaded page, an empty Message, an empty parse cache, and the highlighting, diagram and chart code already loaded. Each token is rendered on its own, four to a frame, so the fastest a run can finish is about 11 seconds.

### Reproduce it

```sh
pnpm install
pnpm --filter @sahm/web build --profile
pnpm --filter @sahm/web start
```

Open <http://localhost:3000/en/bench>, press **Run memoized** or **Run naive**, and keep the tab in front until it ends. Reload the page between runs. Without `--profile`, React doesn't time its commits, and the page says so.
