# shadcn is the web app's main component library

The web app's UI is built from shadcn components. A component of our own is written only after a search shows shadcn has none that fits. Until now most controls were built by hand, even where shadcn had them, so each one needed its own styling, keyboard support and fixes.

## Consequences

- `DESIGN.md` still decides the look (ADR 0006): shadcn's CSS variables are generated from the **Brand tokens**.
- shadcn components are copied into `common/components/ui/`, so we own the code. The fewer edits a copy has, the easier it is to update.
- Feature Modules compose these components and style them with **Brand tokens**; they don't copy or rebuild them.
- What shadcn has no match for stays ours: the streaming Markdown engine (ADR 0004), the Tiptap composer (ADR 0008), and follow-scroll with the virtualised history.
- The mobile app isn't affected: shadcn is for the web.

## Considered Options

- **Keep building our own**: rejected; slower to build and harder to change.
- **A packaged library, such as MUI or Mantine**: rejected; it brings its own theme, which would compete with `DESIGN.md`.
