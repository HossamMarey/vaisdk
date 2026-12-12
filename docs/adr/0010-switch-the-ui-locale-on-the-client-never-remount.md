# Switch the UI locale on the client, never remount

The language switcher in the chat header changes the **UI locale** in place. It doesn't navigate to the other locale's page. `LocaleProvider` holds the active locale in state, along with both message catalogues, and on a switch it swaps the catalogue, sets `lang` and `dir` on `<html>`, updates the shadcn `DirectionProvider`, and replaces the address with the other locale's (`history.replaceState`, not push). The `[locale]` route segment still decides the locale of a fresh load or a reload, so `/ar/chat` arrives in Arabic and right to left from the server.

The chat screen is client state: a streaming **Answer**, the draft, **Queued messages**, an edited **Message**, opened panels and the scroll position live in components and stores that a navigation would unmount. A switch that remounts them would cost the person the **Answer** it interrupted. Phase 6 (saved **Conversations**) and Phase 7 (mobile) both assume the screen outlives a locale change.

## Consequences

- Components read the locale from `useLocale()` (the provider), not from the route's `params`. A prop that came from `params` is stale after a switch, so a component takes it from the hook.
- `LocaleProvider` inside another `LocaleProvider` does nothing, so a screen can carry its own for tests and still follow the layout's.
- Both catalogues ship to the browser together. They're small, and the mobile app reads the same JSON.
- `history.replaceState` goes through Next's own patch, so the router follows the new address without fetching. `usePathname` and `useParams` change with it, but the layout isn't rendered again, so server-side `params.locale` is only the locale the page loaded with.
- Back doesn't undo a switch: no entry is added.
- Server Components that read messages (`getTranslator`) show the locale of the load until the next one. Today that is the brand guide only, which has no switcher.

## Considered Options

- **Navigate to the other locale's route** (`next-intl`'s `Link` or `router.replace`): rejected; the route's layout renders again with new `params`, the client tree under a changed key or Server Component payload may remount, and a streaming **Answer** is lost.
- **A cookie or `Accept-Language` decides the locale**: rejected; the address decides, so a link opens in the language it names (spec #79, out of scope).
- **`next-intl`'s middleware**: rejected for the reasons in `DECISIONS.md` ("`next-intl` runs without its middleware").
