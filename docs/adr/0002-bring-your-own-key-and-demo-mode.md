# Bring your own key, or Demo mode; the server holds no AI key

The server never holds an AI key, not even for local development. A visitor either pastes their own **API key** (kept in their browser's localStorage, or `expo-secure-store` on mobile, and sent with each request only so the server can forward it to the **Provider**), or picks **Demo mode**, where the server replays a **Scripted answer** through the same `/api/chat` route and the same streaming format as **Live mode**. The public demo therefore costs the owner nothing and cannot spend anyone's money but the visitor's own, and the client, the mobile app and the renderer have exactly one code path to test.

## Considered Options

- **A server-side key, with a `MOCK_LLM` switch for no-key runs**: rejected; any visitor could spend the owner's credit, and "mock" as a server-wide switch would be a second concept next to the visitor's own Demo mode choice.
- **Demo mode inside the client only (no network)**: rejected; it would skip the real streaming transport, so Demo mode would not prove the path Live mode uses.

## Consequences

- Phase 2 is built and accepted in Demo mode only; the first real-key check is in Phase 2.5.
- Because a real paid key passes through, these rules stay even in a demo: never log the key or put it in errors or URLs, allow only allowlisted providers and models (no custom base URL), cap output tokens, and send a strict CSP.
- No rate limiting and no guest message limits: the visitor pays for Live mode and Demo mode is free, so there is nothing to protect. Both are listed as next steps.
