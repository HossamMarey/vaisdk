# The web composer is a Tiptap editor that sends plain Markdown

The web composer styles Markdown as it's typed, which a `<textarea>` can't do. It is built on Tiptap 3 (ProseMirror). The editor only changes how the draft looks: the draft is stored, queued, recalled and sent as the plain Markdown text the person typed, so a **Message** stays a string for the route, the **Provider** and the mobile app.

## Consequences

- A rich editor has no native answer for Arabic and IME typing. The Enter guard, each paragraph's direction and the cursor in mixed text are ours to get right, and are checked by hand in Chrome, Safari and on a phone.
- The editor is a large dependency, so it loads after the first paint.
- jsdom can't run a rich editor faithfully. Tests of typing, IME and Markdown styling need a real browser; the chat screen tests set the draft some other way.
- It gives each paragraph of a draft its own direction, which a `<textarea>` can't.
- The mobile app keeps a plain text input, because Tiptap doesn't run in React Native.

## Considered Options

- **A plain `<textarea>`**: rejected; it can't show formatting. It was the plan until the person building Sahm asked for live Markdown.
- **A `<textarea>` with a preview below it**: rejected; it isn't live writing, and takes room on a phone.
- **A `<textarea>` with a styled copy drawn behind it**: rejected; the two drift apart as soon as bold or headings change a letter's width.
- **Lexical or CodeMirror 6**: either could work. Tiptap is preferred because T3 Code ships this same feature on it, so its answers to the hard cases can be read (`docs/research/t3code-chat.md`).
