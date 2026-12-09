# One pnpm monorepo shared by web and mobile

The Next.js web app and the Expo mobile app live in one pnpm workspace. Everything that is not UI lives in `packages/*` and is shared by both apps: the brand tokens, the Markdown core, the Zod schemas and types, the scripted answers and the i18n messages. This lets the mobile bonus reuse the hard parts instead of rebuilding them, and keeps both apps on one brand and one set of types. The cost is workspace tooling and the rule that shared packages never import Next.js or React DOM.

## Considered Options

- **Two separate repos**: rejected; the shared parts would have to be published or copied, and would drift apart.
- **Turborepo**: optional on top of pnpm workspaces; add it only if build times need caching.
