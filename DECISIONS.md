Big, hard-to-reverse decisions are ADRs in [`docs/adr/`](docs/adr/). This file logs the small ones.

## TypeScript 6.0, not 7.0

- **Decision:** pin TypeScript to `~6.0.3`.
- **Why:** TypeScript 7.0 is the latest release, but `typescript-eslint` 8.75 only supports `<6.1.0`, and the lint gate depends on it.
- **Alternatives:** TypeScript 7 for type checking next to 6 for linting; rejected, two compilers can disagree.

## Next.js agent files turned off

- **Decision:** set `agentRules: false` and `experimental.agentUpgrade: false` in the web app's Next.js config.
- **Why:** Next.js 16.5 otherwise writes an `AGENTS.md` into the app on every `next dev`, and `CLAUDE.md` is the one source of agent instructions.
- **Alternatives:** commit the generated file; rejected, a second instruction file that rewrites itself.

## Brand build runs on Node's own TypeScript support

- **Decision:** `pnpm brand:build` is `node packages/brand/scripts/build.ts`, so `@sahm/brand` imports its files with their `.ts` extension.
- **Why:** Node 24 runs TypeScript without a loader, so the build that `predev` and `prebuild` depend on needs no extra tool.
- **Alternatives:** `tsx`; rejected, a dependency for something Node already does.

## A missing Brand token fails the brand build

- **Decision:** the brand build adds an error for every Brand token the shadcn variables need and `DESIGN.md` lacks, light or `-dark`.
- **Why:** the design.md linter accepts such a file (even unparsable front matter is only a warning), and the output would hold `undefined` colors.
- **Alternatives:** fall back to shadcn's default colors; rejected, the app would silently go off-brand.

## shadcn's copies keep their bracketed sizes

- **Decision:** in `apps/web/common/components/ui/` only, lint allows sizes in brackets (`ring-[3px]`) and skips the file and identifier naming rules. Raw colors are rejected there too. This replaces dropping every bracketed class from a copy; the Button still lacks them until it's copied again.
- **Why:** shadcn is the main component library (ADR 0009), and a copy that matches what its CLI writes is easy to update.
- **Alternatives:** edit each copy to pass; rejected, every update would be redone by hand.

## CI fails a `DESIGN.md` with no readable tokens

- **Decision:** the CI lint step fails when design.md reports an error, and also when it reads no tokens at all.
- **Why:** design.md 0.4.0 reports a YAML syntax error as a warning and exits 0, so a file that lost every **Brand token** would otherwise merge.
- **Alternatives:** fail on any warning; rejected, today's `DESIGN.md` has 23 expected `orphaned-tokens` warnings.

## `eslint-plugin-import-x` for import order

- **Decision:** use `eslint-plugin-import-x`, registered as `import` so the rule is still `import/order`. Node built-ins get their own group ahead of other external imports.
- **Why:** the repo is on ESLint 10, which `eslint-plugin-import` doesn't declare support for; `eslint-plugin-import-x` does.
- **Alternatives:** `eslint-plugin-import` with a peer dependency override; rejected, untested on ESLint 10.

## How the naming table is enforced

- **Decision:** lint tells a file's or identifier's kind from where it is:
  - A file's suffix is required by its folder (`hooks/` holds `use-*`, `services/` holds `*.service.ts`, `*.interface.ts` or `*.schema.ts`, and so on), and near-miss suffixes such as `*.store.ts` are rejected everywhere. Folders inside `app/` get no suffix rules.
  - Every interface in a `.tsx` file must end in `Props`, except in `*-provider.tsx`, `*-context.tsx` and tests.
  - UPPER_SNAKE_CASE is required for top-level values in `*.const.ts` files only.
  - Booleans a library named are exempt: Next.js's `dynamicParams` and shadcn's `asChild`. `ok` in the brand build's result is disabled where it's declared, because spec #1 names it.
  - shadcn's copies in `common/components/ui/` keep shadcn's names: no file or identifier naming rules there.
- **Why:** a lint rule can't tell that a function is a service, an interface is a component's props, or a value is meant as a constant.
- **Alternatives:** require UPPER_SNAKE_CASE for every top-level string or number; rejected, it also catches computed values and Next.js route options such as `revalidate`.

## TypeScript files are linted with type information

- **Decision:** turn on `projectService` for `apps/` and `packages/`. The lint-gate tests give the parser an in-memory TypeScript program instead, because their file paths don't exist on disk.
- **Why:** the `is`/`has`/`should`/`can` rule has to know which names are booleans.
- **Alternatives:** match only `: boolean` annotations and `true`/`false` literals with a syntax rule; rejected, it misses inferred booleans.

## Generated tokens have their own entry points

- **Decision:** apps import `@sahm/brand/tokens`, `@sahm/brand/components` and `@sahm/brand/tokens.json`; the root `@sahm/brand` stays the brand build itself.
- **Why:** the root export pulls in the design.md linter and imports its files with `.ts` extensions, while the generated files import nothing.
- **Alternatives:** re-export the tokens from the root, as plan.md sketches; rejected, an app would need `allowImportingTsExtensions` and a built `dist/` would be needed to run the brand build.

## A size without a pixel value fails the brand build

- **Decision:** a spacing, radius or type size that is not `px` or `rem` (or `em` next to a font size) is an error. Component sizes such as `100%` pass through as written.
- **Why:** the React Native tokens hold pixel numbers only.
- **Alternatives:** leave the token out of `tokens.ts`; rejected, mobile would silently lack a Brand token the web has.

## Spacing tokens take over Tailwind's named widths, except `max-w-*`

- **Decision:** keep the design.md export's `--spacing-xs` … `--spacing-3xl`, although they replace Tailwind's named widths of the same names, and have the brand build give `max-w-xs` … `max-w-3xl` their usual widths back (`--max-width-sm: var(--container-sm)`). In `w-*`, `min-w-*`, `basis-*`, `inline-*` and `max-inline-*`, `sm` still means `8px`. For such a width, add a named token to `DESIGN.md` (like `message-max-width`). `columns-*`, `@sm:`, `sm:` and `max-w-4xl` and up are unaffected.
- **Why:** the spacing variables are what make `p-md` work, and Tailwind looks for a width in `--spacing-*` before `--container-*`. shadcn sizes its dialogs, tooltips and cards with `max-w-*`, which came out a few pixels wide.
- **Alternatives:** bring every width namespace back; rejected, seven names for each, and shadcn needs only this one. Renaming the spacing tokens; rejected, it loses `p-md`.

## What lint counts as a raw design value

- **Decision:** `sahm/no-raw-design-values` checks every string and template literal in `apps/*`, not only `className`. It rejects hex, `rgb()`, `hsl()` and `oklch()` colors, and anything Tailwind takes in brackets as a value: utilities (`p-[13px]`), properties (`[padding:13px]`), modifiers (`bg-primary/[0.15]`) and breakpoints (`max-[600px]:`). Brackets in other variants, such as `data-[state=open]:`, pass, and so does an anchor such as `#add` in an `href`. shadcn's copies may use brackets for anything but a color.
- **Why:** Tailwind builds CSS for a class found anywhere in the source, so a class kept in a constant counts too. A variant such as `data-[state=open]:` selects when a style applies and sets no value.
- **Alternatives:** check only `className`, `cn()` and `cva()`; rejected, moving a class into a variable would get around the rule.

## What the raw design value check misses

- **Decision:** accept two known limits. CSS files are not checked, so a raw value in a `.css` file in `apps/*` passes. Named colors pass too, whether written as CSS (`color: "red"`) or as Tailwind's own palette (`text-white`, `bg-red-500`).
- **Why:** the check is an ESLint rule over JavaScript and TypeScript. Color names are ordinary words, so matching them in every string would flag plain text.
- **Alternatives:** Stylelint for CSS, and removing Tailwind's default palette from the theme; both can be added if raw values slip through review.

## Our own rules for Module boundaries

- **Decision:** two small rules in the shared config, `modules/public-api` and `modules/dependency-direction`, read where an import points from its text (`@/`, relative paths, `@sahm/web`). An app's `config/`, `services/`, `lib/` and `i18n/` sit in the same layer as `common/`.
- **Why:** the lint-gate tests lint files that don't exist, and the rules must catch `../../other-module/hooks/…` as well as `@/modules/…`.
- **Alternatives:** `eslint-plugin-boundaries`; rejected, it resolves each import to a file on disk and needs a resolver plugin for `@/`. `no-restricted-imports`; rejected, a pattern can't tell a relative path into another Module from one inside the same Module.

## Tests beyond the spec's two seams

- **Decision:** keep the unit tests that sit outside the lint gate and the brand build function, although spec #1 says there are exactly two test seams. They cover the CI scripts for `DESIGN.md` (lint and diff summary), the contrast utility, and in the web app the brand guide token and `cn` utilities and the `[locale]` layout and page. The placeholder tests in `markdown`, `shared` and `i18n` are ones the spec asks for.
- **Why:** this is logic with its own edge cases that neither seam reaches.
- **Alternatives:** delete them to match the spec; rejected, it loses coverage and gains nothing.

## Tests set the replay's pace through the chat handler

- **Decision:** `route.ts` is `export const POST = createChatHandler()`. Tests build the same handler with their own `pace`, a function called before every chunk, which resolves at once or holds the stream right there. `createChatTestServer` (beside the route) wraps it for both test seams.
- **Why:** a Next.js route file may export only route things, and a test has to stop a stream at a chosen point without waiting on, or racing, real time.
- **Alternatives:** fake timers everywhere; rejected, they can say "after 2 seconds" but not "just before the Tool call's result". They are still used to check the real speed and that an abort leaves no timer.

## Scripted answers are checked by a test of their own

- **Decision:** `scripted-answers.test.ts` in `@sahm/shared` parses everything in `SCRIPTED_ANSWERS` with `scriptedAnswerSchema`, outside the spec's two test seams.
- **Why:** types can't catch blank text, a Source address that isn't a web page, or two answers with one ID.
- **Alternatives:** parse each answer when the route replays it; rejected, a broken answer would fail for the person instead of in CI.

## How a Message matches a Scripted answer's keywords

- **Decision:** a keyword matches a whole word, also with a plural "s", and in Arabic also with a joined "و", "ف", "ب", "ك", "ل" or "ال" in front. Each script's keywords are in its own language.
- **Why:** matching any substring would find "react" in "reactions". An Arabic speaker whose topic no Arabic script covers should get an answer they can read.
- **Alternatives:** Arabic keywords on the English scripts; rejected, an Arabic question would get an English answer. A stemming library; rejected, too much for a handful of scripts.

## A chart's `series` names a key and a label

- **Decision:** in a ` ```chart ` block, `series` is a list of `{ "key", "label" }`: `key` names the field in each `data` row, and `label` is what the legend shows. `type`, `data` and `xKey` are as in `plan.md` Phase 3.
- **Why:** `plan.md` doesn't say what a series holds, and the Scripted answers need a shape before Phase 3 writes the schema.
- **Alternatives:** a list of field names; rejected, the legend would show `population` with no unit.

## `rtl:` goes by `lang`, not `dir`

- **Decision:** the web app redefines the variant as `:where(:lang(ar))`. Each **Block** of an **Answer**, and each paragraph of the composer, a user **Message**, a **Queued message** and **Reasoning**, gets its `dir` from `detectDir` and the `lang` that goes with it (`rtl` is `ar`, `ltr` is `en`). Anything that sets its own `dir` sets `lang` too.
- **Why:** the build rewrites Tailwind's `:dir(rtl)` into a list of `:lang()` selectors for older browsers, so `dir="auto"` never switched the typography. Its `[dir=rtl] *` fallback also matches everything in the Arabic UI, an English **Block** included. A **Block** carries the `rtl:` typography classes itself, so an Arabic paragraph in an English **Answer** gets Arabic type.
- **Alternatives:** raise the browser targets so `:dir()` survives; rejected, it drops older browsers. A second `ar:` variant for typography; rejected, two variants that always agree.

## A nonce Content-Security-Policy, so pages render per request

- **Decision:** `proxy.ts` gives every page a policy with a fresh nonce, and the `[locale]` layout is `force-dynamic`. Scripts come from Sahm's own address or carry the nonce (no `'strict-dynamic'`), and the browser connects only to Sahm. `instrumentation-client.ts` sets Zod to `jitless`, because Zod otherwise tries `eval`.
- **Why:** the **API key** is kept in the browser, so an injected script must not run. Next.js writes inline scripts into each page, and only a page rendered for the request can put the nonce on them.
- **Alternatives:** `'unsafe-inline'` scripts with static pages; rejected, it lets an injected script run. Next.js's hash-based integrity; rejected, experimental.

## What the Content-Security-Policy leaves open

- **Decision:** inline styles are allowed; styles and fonts come from Sahm only (see "Fonts load through `next/font`"). Next.js's built-in 404 for an unmatched path (such as `/en/nothing`) stays static, so its scripts are blocked and only its HTML shows.
- **Why:** the brand page uses `style` attributes, and Radix adds `<style>` tags for dialogs and menus. Styles can't read the **API key**. The 404 needs no script.
- **Alternatives:** a nonce for styles too; rejected, it blocks `style` attributes. A custom `global-not-found`; rejected, experimental, for a page that already reads correctly.

## Effort is the AI SDK's `reasoning` setting

- **Decision:** the chosen **Effort** is passed to `streamText` as `reasoning`, and only for a **Model** that reasons. This replaces the per-Provider mapping table in `plan.md` Phase 2.5.
- **Why:** AI SDK 7 turns the one setting into what each **Provider** expects (for Google, `thinkingLevel`).
- **Alternatives:** `providerOptions` per **Provider**; rejected, a table to keep up with every new **Model**.

## Routes pass the Provider adapters in

- **Decision:** each **Provider**'s server code is an adapter in `common/services/`, marked `server-only`. `app/api/key-check/route.ts` passes them to the `ai-settings` Module's handler, which imports only their type.
- **Why:** the browser imports that Module's **Public API**, so anything the handler imports reaches the bundle; importing the adapters put all of `@ai-sdk/google` in it.
- **Alternatives:** a second, server-only entry point per Module; rejected, ADR 0007 allows one **Public API**.

## Tests replace a Provider's server, not the AI SDK

- **Decision:** the chat and key check handlers take a `providerFetch`. Tests pass `createProviderStandIn()` (`app/api/provider-stand-in.ts`), which answers in each **Provider**'s own wire format and refuses any other host.
- **Why:** what the **Provider** receives, and how its failures are read, are only covered if the AI SDK runs for real.
- **Alternatives:** the AI SDK's mock models; rejected, they skip the request, the headers and the error parsing.

## OpenAI isn't asked for Reasoning summaries

- **Decision:** OpenAI requests send `reasoningSummary: null`, next to `store: false`, so an OpenAI **Answer** shows no **Reasoning** text.
- **Why:** the AI SDK asks for a summary whenever **Effort** is set, and OpenAI may give summaries only to verified organizations, so an ordinary **API key** would be refused.
- **Alternatives:** ask, and retry without when refused; rejected, a second call and a second way to fail.

## One Provider's own stream chunks stay on the server

- **Decision:** the chat route drops `custom` chunks from a **Live mode** stream.
- **Why:** Anthropic sends one about the call before any text. The chat has no use for it, and would take it for the start of the **Answer**.
- **Alternatives:** ignore it in the chat; rejected, every client, the mobile app included, would have to.

## Reasoning never leaves the browser again

- **Decision:** the chat drops **Reasoning** parts from the **Conversation** before sending it, although the route would leave them out of what the **Model** gets anyway.
- **Why:** they can be long, they carry each **Provider**'s signatures, and they count against the request size limit for nothing.
- **Alternatives:** send them and let the route drop them; rejected, a long **Conversation** would hit the limit sooner.

## How the chat knows an Answer ended early

- **Decision:** it's in the **Message**'s metadata. The route sets `isCutOff` when the finish reason is `length`. The chat sets `errorCode: "aborted"` on Stop, adding an empty **Answer** to carry it when nothing had arrived yet.
- **Why:** a label belongs to one **Answer**: it stays as the **Conversation** goes on, and goes when Regenerate replaces that **Answer**. Only the browser knows about a Stop.
- **Alternatives:** state beside the **Conversation**; rejected, a second list to keep in step, and to save in Phase 6.

## A failure travels as the same JSON, before or during a stream

- **Decision:** a refused request's body and a failed stream's `errorText` are both `{ error, retryAfter?, errorId? }` (`errorResponseSchema`). A stream that ends because of a safety filter, or closes before the **Answer** is complete, gets an error chunk in place of its finish.
- **Why:** the AI SDK gives the browser one string for either, and neither of those two endings raises an error of its own, so a cut-off **Answer** would look complete.
- **Alternatives:** send the wait time and error ID in the **Message**'s metadata; rejected, a refused request has no **Message**.

## `network` is only the browser's own connection

- **Decision:** the card says `network` when the request to Sahm's server fails or its stream breaks. When the server can't reach the **Provider**, or that connection drops, the code is `provider_unavailable`.
- **Why:** "You're offline" would be wrong, and Retry is held back until the browser is online.
- **Alternatives:** `network` for both; rejected, the person would check a connection that works.

## Retry appears once the AI settings change

- **Decision:** the cards for `invalid_key`, `insufficient_quota` and `model_not_found` offer only the fix. After the person saves a new key or picks another **Model**, the same card also offers Retry.
- **Why:** without it the question would have to be typed again, and before it, Retry could only fail the same way.
- **Alternatives:** retry by itself when the settings change; rejected, it spends the person's credit unasked.

## The browser makes an error ID when none came

- **Decision:** an `unknown` failure with no ID from the server, such as a gateway's error page or a request the route couldn't read, gets one in the browser, which logs it to the console.
- **Why:** the card promises an ID to report, and the server never saw some of these failures.
- **Alternatives:** show no ID; rejected, the person would have nothing to quote.

## An image in an Answer is only a link

- **Decision:** the Markdown renderer turns an image into a link with its alt text (or its address, when it has none), opening in a new tab. At an address that isn't `http`, `https` or `mailto`, and inside another link, only the words are left.
- **Why:** an **Answer** is text from a **Model**, and loading an image from it would tell another site that, and when, the person read it. The address itself could carry parts of the **Conversation**.
- **Alternatives:** load images through a proxy on Sahm's server; rejected, more to build and run for a chat that never needs pictures. Drop them; rejected, the person would lose the link.

## Syntax highlighting uses Brand tokens, not a ready-made Shiki theme

- **Decision:** `DESIGN.md` and `DESIGN.alt.md` define six syntax color **Brand tokens** (`syntax-comment`, `syntax-keyword`, `syntax-string`, `syntax-number`, `syntax-function`, `syntax-type`), each with a `-dark` sibling. Shiki receives a custom theme whose token colors point at the generated `--color-syntax-*` CSS variables, so `.dark` and a rebrand both work with zero code edits.
- **Why:** `plan.md` Phase 3 mentions Shiki's `github-light` and `github-dark` themes, but `CLAUDE.md` requires every color in `apps/*` to come from **Brand tokens** so swapping `DESIGN.md` restyles the whole app.
- **Alternatives:** ship `github-light` and `github-dark`; rejected, code blocks would ignore a rebrand and carry hard-coded palette colors.

## A Block's direction is read from the drawn Markdown

- **Decision:** the `markdown` package reads each **Block**'s prose from its parsed tree: it leaves out code, a link that is only its address, and anything that sets its own `dir`, such as math. `detectDir` counts what's left, and the result is kept with the parsed **Block**. A **Citation** is a number, so it has no letters to count.
- **Why:** the direction has to agree with what a person reads, and the parser is what decides what is code, a link or math. The tree is already parsed for drawing, so reading it costs nothing more.
- **Alternatives:** strip code from the source with patterns; rejected, it would disagree with the parser on unsafe links, raw HTML and open fences.

## A Block of an Answer settles its direction on its first ten prose words

- **Decision:** a **Block** is judged on its first ten prose words (`SETTLING_WORD_COUNT` in `@sahm/shared`), and only on words that are followed by a space until it is final. Until it has them it keeps the direction of the **Block** before it; once it has them, or turns final with fewer, `detectDir` decides from them and it never changes. The first **Block** of an **Answer** starts from the direction its user **Message** ends in. A user **Message** goes by its lines instead (see the next entry). Each text part of an **Answer** starts from where the part before it ended.
- **Why:** a **Live block** that followed the majority of all its words would flip back and forth as it grows. Deciding from a fixed prefix means it changes at most once, and it gets the same direction growing as when it's drawn again from the saved text. A half-written last word or URL could change which words count, so it waits for its space.
- **Alternatives:** the first strong letter; rejected, an Arabic paragraph that opens with "React" reads backwards. Re-deciding on every token; rejected, the direction would jump while a person reads. The tests pin the rule ("at most once, same as when drawn again"), not the number, so ten can be tuned.

## A line a person types is decided by the first words that make it clear

- **Decision:** each line of the composer, a user **Message**, a **Queued message** and **Reasoning** goes by `settleLineDir` in `@sahm/shared`, not by the ten words of a **Block**. It's right to left as soon as its Arabic words outnumber the others (an Arabic first word is enough), and left to right once it has three others (`LATIN_LEAD_WORD_COUNT`) that outnumber the Arabic. Until then it keeps the direction of the line before it, the first one the **UI locale**'s. Once decided it stays, whether the cursor is on it or not. Code and addresses aren't counted. The composer's plain box, which has one direction, takes its first line's.
- **Why:** what a person sees as they press Enter has to be what the sent and the **Queued message** show, and again when drawn from saved text, so the direction can only depend on the text. The line being typed may change once, so it can't follow the majority as it goes: "React هو مكتبة" would turn twice in the Arabic UI. Under the ten-word rule a short Arabic line read left to right while typed in the English UI and right to left once sent. The cost: a line of one or two English words after an Arabic one, or in the Arabic UI, stays right to left, and a line that opens in Arabic stays right to left even if the rest is English.
- **Alternatives:** judge the line under the cursor differently from the rest; rejected, it's the line that gets sent. Save each line's direction with the **Message**; rejected, it wouldn't come back from the text alone. Two English words instead of three; rejected, an Arabic line often opens with a two-word name such as "Next.js".

## The chat screen reads the Conversation through selectors

- **Decision:** the screen holds the AI SDK's `Chat` and each part of it follows one thing with `useChatSelector`: the screen the request's status, the list which **Messages** there are, each **Message** itself. The hook listens with the `Chat`'s `~register…Callback` methods.
- **Why:** `useChat` renders its caller for every token, which is the whole screen.
- **Alternatives:** `useSyncExternalStore`; rejected, it renders every token on its own, where `useChat` lets React batch a burst. A copy of the **Conversation** in a Zustand store; rejected, a second copy to keep in step.

## What Repair guesses while the text is still arriving

- **Decision:** a few half-written things look like finished ones, so Repair picks one reading. A `$` before a number with nothing mathematical after it is a price. A `[` with no `]` is a link being written. A `*` between two digits multiplies. A table's last row shows once it ends in `|`, so in a table written without side pipes it shows when the next row starts.
- **Why:** only the next tokens could tell, and a wrong guess shows for a moment: Repair stops when the **Block** is final.
- **Alternatives:** hold back anything ambiguous until the **Block** is final; rejected, whole sentences would appear late.

## When a `$` is math

- **Decision:** a `$` opens math only when no space follows it, and closes it only when no space comes before and no digit after. The next `$` closes it or nothing does. `$$…$$` is display math, also inside a sentence. `remarkKeepPrices` adds the rule to `remark-math`'s tokenizer.
- **Why:** prices such as `$5 and $10` have to stay text, and `remark-math` alone pairs any two dollar signs.
- **Alternatives:** no single-`$` math; rejected, Models write inline math that way. Checking the formulas after parsing; rejected, a wrongly paired `$` has already taken the next formula's opening one.

## Math KaTeX can't draw shows as code

- **Decision:** a formula with an error, or with a command that loads or links to things (`\href`, `\includegraphics`, `\htmlClass` and the like), shows its TeX as code.
- **Why:** an **Answer** is text from a **Model**, so those commands stay off. KaTeX draws a command it refuses in red instead of failing, so `rehypeMath` runs `rehype-katex` one formula at a time and looks for both.
- **Alternatives:** KaTeX's own error output; rejected, red text that means nothing to the reader.

## A diagram gets a box of one height

- **Decision:** a Mermaid diagram and its placeholder are both `h-96` tall. A taller diagram scrolls inside the box. A wider one shrinks to fit down to three quarters of its size, then scrolls too.
- **Why:** a diagram's size isn't known until it's drawn, and what's below it must not move then. The flowchart in the streaming Scripted answer is about 1,000px tall, and Mermaid would otherwise shrink a wide one until its labels can't be read.
- **Alternatives:** let the box grow once the diagram is drawn; rejected, everything below jumps. Guess the height from the source; rejected, it depends on the diagram's kind and layout.

## The bench's naive renderer lives in the `markdown` package

- **Decision:** `@sahm/markdown/react` also exports `NaiveMarkdown` (nothing memoised, no parse cache), an `onBlockRender` callback on both renderers, and `clearParseCache`. Only the bench page uses them.
- **Why:** the two measurements are comparable only if both split, repair, parse and draw with the same code, and that code is inside the package. A test holds both to the same HTML.
- **Alternatives:** a naive renderer in the `bench` Module; rejected, it would need the parser in the Public API, or measure a different one. Count renders with React's Profiler; rejected, it reports nothing in an ordinary production build.

## Browser tests run the built app

- **Decision:** a second test seam beside the chat screen in jsdom: `pnpm test:browser` builds the app, and Playwright tests it in **Demo mode**, in Chromium and WebKit, in both **UI locales**. The tests are `apps/web/e2e/*.e2e.ts`, so `pnpm test` doesn't run them. The server starts on port 0, and Playwright reads the port it got from its output.
- **Why:** jsdom has no layout, so it can't show whether the chat follows an **Answer**, which **Messages** a long **Conversation** draws, or how the composer behaves in a real browser. With a free port, several worktrees can run the tests at once.
- **Alternatives:** Vitest's browser mode; rejected, it tests components, not the built app with its routes and Content-Security-Policy. A fixed port; rejected, two worktrees would collide.

## The queue stays paused until the person says so

- **Decision:** Stop or a failed **Answer** pauses the queue of **Queued messages**. It stays paused, even after a retry or a newer **Message** gets an **Answer**, until the person presses its Send button or empties it. A **Message** sent from the composer meanwhile goes at once, ahead of the queue.
- **Why:** after stopping or a failure the person may no longer want what they queued, and sending it unasked spends their credit. The AI SDK's own `experimental_queue` isn't used: it resumes on the next send and drops the queue on Regenerate.
- **Alternatives:** resume once an **Answer** succeeds; rejected, a retry would set off **Messages** the person thought were on hold.

## The composer's editor holds plain text

- **Decision:** the Tiptap editor's document (ADR 0008) is the draft's text, one paragraph for each line, with no marks and no other kinds of node. Direction, and later Markdown styling, are decorations drawn over it. The rest of the chat reads, sets and focuses the draft through `ComposerDraft`, which the editor and the plain box both offer.
- **Why:** what is sent must be what was typed, character for character. A document of headings, lists and bold marks would have to be written back as Markdown, which picks its own markers, spacing and escapes.
- **Alternatives:** Tiptap's StarterKit with its Markdown extension; rejected, `__bold__` would come back as `**bold**`. One paragraph with hard breaks; rejected, direction is set for each paragraph.

## Enter adds a line on touch screens

- **Decision:** when the device matches `(pointer: coarse)`, pressing Enter in the composer adds a new line instead of sending, and only the Send (or Queue) button sends.
- **Why:** most phone on-screen keyboards have no Shift+Enter, so Enter-to-send makes it impossible to write multi-line prompts or Markdown blocks on a phone.
- **Alternatives:** Enter-to-send everywhere as `plan.md` first wrote; rejected, phone users couldn't insert line breaks. Checking viewport width instead of `(pointer: coarse)`; rejected, a narrow desktop window still has a physical keyboard with Shift+Enter.

## The composer's styling is read from the draft by a parser

- **Decision:** after each change, `remark` (with GFM) reads the whole draft, and what it finds is drawn as decorations. A marker is hidden with CSS while the cursor is elsewhere, so the text is all still there. A list's dash is drawn as a bullet, and a list's number always shows. A heading made by underlining a line isn't styled. The drawing holds still while an IME word is being composed, and while the mouse button is down.
- **Why:** it's the grammar that draws an **Answer**, so what looks bold in the composer is bold there. Hiding a marker while a word is composed beside it can cut the word off, and showing one under a pressed button moves the text under the pointer. A `-` on its own, on the way to a list, would turn the line above into an underlined heading.
- **Alternatives:** patterns for each kind of Markdown; rejected, they disagree with the parser on nesting, code and half-written text. Tiptap's input rules; rejected, they replace the characters typed with formatting.

## The virtualised history stays in the page's flow

- **Decision:** the **Messages** that `@tanstack/react-virtual` draws are ordinary rows, one after another, with margins standing in for the ones left out. The last **Message** is a sibling the virtualiser doesn't know, keyed like the rest. While following, the virtualiser never moves the scroll position; once released, it corrects it when a **Message** above the view changes height. The browser's own scroll anchoring is off.
- **Why:** a **Message** that grows moves what's below it in the same frame, and one that stops being the last stays the same element, so its focus and drawn diagrams survive. Follow-scroll and the virtualiser writing the position from different readings left the long **Conversation** short of its end.
- **Alternatives:** the library's usual absolutely positioned rows; rejected, rows overlap until React catches up with a new height. The library's `anchorTo: "end"` and `followOnAppend`; rejected, follow-scroll already does this, and the last **Message** is outside the virtualiser.

## What find searches

- **Decision:** find searches what the person reads in a **Message**: its prose, tables and code. It leaves out Markdown markers, link addresses, math, diagrams, charts, **Citations**, **Reasoning**, **Tool calls**, the sources list and the page's own words, such as a code block's header. That goes for math or a chart that couldn't be drawn and shows as code, too. Before comparing, both sides lose diacritics, tatweel and case, and every form of alef becomes one; hamza on waw or yeh stays. A match can cross formatting, but not from one paragraph, heading, list item, table cell or code block to the next.
- **Why:** the count comes from the data (`getReadableText` in the `markdown` package), so that **Messages** not on the page are found, and the highlights from the page. Both have to agree on what is text, and the page can only highlight what it draws as text.
- **Alternatives:** search the Markdown source; rejected, it finds markers and addresses nobody can see, and misses a word that is partly bold. Draw every **Message** while find is open; rejected, a long **Conversation** is what find is for. The browser's own find; it only sees the **Messages** drawn, so it stays one more key press away, from the find box.

## Tailwind's text sizes and fonts mean Brand type

- **Decision:** the brand build sets `text-xs`, `text-sm`, `text-base` and `text-lg` to the size and line height of `label`, `body-sm`, `body-md` and `heading-md`, and `font-sans`, `font-heading` and `font-mono` to their Brand fonts. An element with an Arabic `lang` sets the same variables to the `-ar` values, and one with any other `lang` sets them back.
- **Why:** shadcn's components use these names, so a copy comes out in the right type in both languages with no edits, an English fragment in the Arabic UI included.
- **Alternatives:** `rtl:` classes on every copy; rejected, each is styled twice and drifts from shadcn's.

## shadcn's copies get the app's `cn` through a path alias

- **Decision:** `apps/web/tsconfig.json` points the module name `cn` at `common/utils/cn.util`.
- **Why:** the shadcn CLI writes `import { cn } from "cn"`, and the bare package reads `text-body-sm` as a color and drops it.
- **Alternatives:** change the import in every copy; rejected, it comes back with every update and nothing looks broken until a class goes missing.

## Visits are counted only on Vercel

- **Decision:** the `[locale]` layout draws Vercel's `<Analytics />` only in a production build with `VERCEL=1`, which Vercel sets on its deployments. It sends page views and nothing else. The browser tests start a second server with `VERCEL=1` and stand in for Vercel's script.
- **Why:** only Vercel serves the script. Anywhere else it's a 404 in the console, and under `next dev` the package loads it from a host the Content-Security-Policy blocks. On Vercel it comes from Sahm's own address, so the policy stays as it is.
- **Alternatives:** draw it everywhere, as Vercel's guide does; rejected, every local and CI page would log an error.

## The composer's layout CSS sits outside the cascade layers

- **Decision:** in `globals.css`, the draft's size and the one-line phone composer are written outside any `@layer`.
- **Why:** they're keyed on data attributes of shadcn's `InputGroup` and `Textarea`, whose own classes (`min-h-16`, `flex-col`, `w-full`) are utilities and would otherwise win.
- **Alternatives:** classes where the components are used; rejected, `min-height: 2lh` and the collapsed state need bracketed values, which lint rejects outside the shared UI folder. Edit the copies; rejected, they stay close to shadcn's.

## One lint rule for plain controls and Radix

- **Decision:** `ui/shadcn-only` rejects `<button>`, `<input>`, `<textarea>`, `<select>`, `<label>` and `<table>`, and imports from `radix-ui` or `@radix-ui/*`, in `apps/web`. It skips `common/components/ui/`, unit and browser tests (`*.test.*`, `*.e2e.ts`) and `vitest.setup.ts`. Its message names the component to use. It doesn't apply to the mobile app, and it checks JSX elements only, not `createElement("button")`.
- **Why:** after the shadcn replacements (#67), a hand-built control is the one way the old duplication comes back. A rule named `ui/…` rather than `sahm/…` because ESLint rejects a second `sahm` plugin object.
- **Alternatives:** `no-restricted-syntax` selectors; rejected, no way to name what to use per element.

## Interface numbers use Western digits in both locales

- **Decision:** the interface writes numbers with `Intl.NumberFormat` for the **UI locale**, with Western digits (0–9) in Arabic too. `INTL_LOCALES` in `apps/web/config/locales.const.ts` gives the formatter `ar-u-nu-latn` and `en-u-nu-latn`, so plural rules and separators still follow the language. Interface code formats a number with `formatNumber` or passes it to a message (`{count}`), never `Intl.NumberFormat(locale)` with the bare locale. **Answer** text is never rewritten: digits appear as the model wrote them.
- **Why:** most Arabic tech products show 0–9, and **Answers**, code and model names already do, so one digit style keeps a page from mixing two.
- **Alternatives:** Arabic-Indic digits (٠–٩) in Arabic; rejected, they'd sit next to Western digits in every **Answer** and model name.

## `next-intl` runs without its middleware

- **Decision:** `next-intl` supplies message lookup, ICU plurals and rich-text tags only. Its middleware and `getRequestConfig` plugin aren't used. `LocaleProvider` (a Client Component) puts the active catalogue in `NextIntlClientProvider`, and Server Components read messages through `getTranslator` (`createTranslator`).
- **Why:** locale detection stays where it is, so the nonce Content-Security-Policy that `proxy.ts` sets is untouched, and `[locale]` in the address stays the one source of the **UI locale**. The middleware would add a second place that decides the locale and rewrites requests.
- **Alternatives:** `next-intl`'s middleware and request config; rejected for the reasons above.

## One lint rule for physical direction classes

- **Decision:** `rtl/logical-classes` rejects `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l`/`border-r`, `rounded-l`/`rounded-r` and the four corners (`tl`, `tr`, `bl`, `br`), `scroll-m`/`scroll-p` with `l` or `r`, and `float-`/`clear-` with `left` or `right`, in `apps/web`, with any variant prefix, `-` sign or `!`. Its message names the logical class (`md:-ml-2` → `md:-ms-2`). It checks every string and template, as `sahm/no-raw-design-values` does. It skips unit and browser tests only: the shadcn copies in `common/components/ui/` are covered too, because none of them needs a physical class today. An LTR island that really needs one adds a disable comment that says why. It doesn't apply to the mobile app.
- **Why:** one physical class breaks the Arabic layout and nothing else notices (Phase 5, #79). A separate plugin name (`rtl/…`), because `ui/` already belongs to the `ui/shadcn-only` plugin object and ESLint rejects a second object under one name.
- **Alternatives:** `no-restricted-syntax` selectors; rejected, no way to name the logical class per match. Letting the shadcn copies through; rejected, they are already logical, so an exception would only hide a regression. Directional icons (send, arrows, chevrons) are not linted: a test checks that they carry `rtl:-scale-x-100` and the others don't.

## Fonts load through `next/font`

- **Decision:** the families named in `typography` of `DESIGN.md` (Latin, Arabic and mono) load through `next/font/google` in `apps/web/config/brand-fonts.const.ts`, which Next.js downloads at build time and serves from Sahm's own address. Each loader sets a `--font-family-<name>` variable on `<html>`, and the generated `theme.css` reads every `--font-*` family through that variable, with the Brand name as its fallback. The Google Fonts `<link>` tags and the two Google hosts in the Content-Security-Policy are gone. A test fails when a family or weight in the Brand tokens has no loader. The body takes the Arabic font by `body:lang(ar)`, not by `[dir="rtl"]`.
- **Why:** no request to a third party, so no extra hosts in the policy and no font arriving after the first paint. `next/font` preloads the files and writes a fallback fitted to each font's size, which the variable brings in, so a late font doesn't move the text. The variable keeps the Brand name in `DESIGN.md` and the generated CSS the one source of the family, with no second font list in the app.
- **Alternatives:** keep the `<link>` tags; rejected, they cost two hosts in the policy and a visible swap. Write the `next/font` family names into the CSS by hand; rejected, a rebrand would then change `DESIGN.md` and the CSS separately.

## Checks run with a few workers

- **Decision:** `pnpm test` uses at most 4 Vitest workers, and never more than one per thread but one. `vitest.config.ts` declares each workspace under `apps/` and `packages/` as a project and sets the number on each. `pnpm test:browser` keeps 4 Playwright workers, 2 in CI, and only one browser suite runs on a machine at once.
- **Why:** Vitest takes every thread but one by default, so a few worktrees checking at once ran several times as many workers as the machine has threads, and slow tests timed out. On an 8-core, 16-thread machine the slowest tests took a third to a half as long with 4 workers as with 15. The price is that one run on an idle machine takes about twice as long, 130 to 165s against 70 to 95s. A 4-thread CI runner gets 3, which is what Vitest gave it already.
- **Alternatives:** `maxWorkers` on the root config alone; it does nothing, a project doesn't take it. `VITEST_MAX_WORKERS` set by the config; rejected, it also overrides `--maxWorkers` on the command line. A `vitest.config.ts` with the number in every workspace; rejected, four new files for packages that need no config.

## React's two classic hooks rules, as errors

- **Decision:** lint runs `rules-of-hooks` and `exhaustive-deps` from `eslint-plugin-react-hooks` as errors on the apps and packages, except browser tests, where `use` is Playwright's.
- **Why:** a hook called after an early return crashed a page (#90), and types can't catch it. There was one `exhaustive-deps` violation, so it needs no softer level.
- **Alternatives:** the plugin's `recommended` preset; rejected, it adds the React Compiler's rules, and Sahm isn't built with the compiler.

## Some chat tests leave highlighting off

- **Decision:** in `markdown.test.tsx`, the chat screen's long Answer test replaces `highlightCode` with one that highlights nothing. The "code blocks" tests use the real one.
- **Why:** Shiki compiles its patterns on first use, which was nearly half of that test, and it asserts nothing about colors.
- **Alternatives:** a longer timeout; rejected, it was already the longest in the file. Stream a shorter Answer; rejected, the long Answer all the way through is what the test is for.

## `@parcel/watcher` and `@swc/core` run no install script

- **Decision:** `allowBuilds` in `pnpm-workspace.yaml` denies the build scripts of `@parcel/watcher` and `@swc/core`, both dependencies of `next-intl`.
- **Why:** both ship their native binary as a prebuilt package in `optionalDependencies`, so neither needs a script to run. `@parcel/watcher`'s script compiles only when `npm_config_build_from_source` is set. `@swc/core`'s only checks that the binary loads and, if not, downloads `@swc/wasm` with `npm`. pnpm fails the install on a script nobody decided about (#96).
- **Alternatives:** allow them; rejected, it runs third-party code at install time for nothing.

## The Mascot's signals are a channel of their own, not a store or React state

- **Decision:** `createMascotSignals` in `modules/mascot` holds the Mascot's inputs and tells subscribers each change and each trigger (`send`, `flip`). The composer calls it from its event handlers, the composer's editor reports the caret and each edit, and a subscription to the `Chat` publishes the Conversation's state. The inputs are specced in `docs/mascot-contract.md`. A person has paused after 1s without an edit, and `typingPace` is the edits in the last 1.5s against 8 a second. `send` fires when the person sends, queued or not, and not when a Queued message goes by itself. The plain box doesn't say where its caret is, so `caretX` is measured there in a hidden copy of the box with a mark at the caret.
- **Why:** none of it may render the composer (ADR 0011), and `send` and `flip` are events, which a store of values has no place for. Nothing it's told is text.
- **Alternatives:** a zustand vanilla store, as the chat's other stores are; rejected, the triggers would need counters that every subscriber compares. Refs passed to the Mascot; rejected, nothing would say when they change.

## What lint counts as a raw motion value

- **Decision:** `motion/tokens-only` is its own rule, on `apps/*` outside tests. It rejects `duration-*` and `delay-*` with a number or brackets, `ease-in`, `ease-out`, `ease-in-out` and bracketed easings, `cubic-bezier()` with numbers written in it, and raw values under the keys of a `motion` transition (`duration`, `delay`, `ease`, `stiffness`, `damping`, `mass` and the like) or of a CSS transition or animation, including one the same file first gives a name, puts in an object or array, or destructures. Zero, `ease-linear` and `"linear"` pass.
- **Why:** zero is no motion and a constant rate is what a loop needs, so neither is a brand choice. Keys are matched in any object, since a transition is often a constant far from the element that takes it. Hover and tooltip delays (`openDelay`, `delayDuration`) and timers are not motion.
- **Alternatives:** check only JSX motion props; rejected, moving the object into a constant would get around it. A raw `delay` that is not motion needs a disable comment that says why.

## What the raw motion check misses

- **Decision:** accept that a raw value imported from another file or returned by a function passes, as does one in a `.css` file, and that timing built into a library stays the library's: `animate-spin`, `animate-pulse`, the default curve of `animate-in` and Recharts' own animation.
- **Why:** the rule reads one file at a time and only JavaScript and TypeScript, like the raw design value check. No app writes those library timings.
- **Alternatives:** Stylelint or `@eslint/css` for stylesheets; can be added if raw values slip through review.

## The Motion tokens and where each went

- **Decision:** DESIGN.md's `motion:` block has no design.md schema, so the brand build reads and checks it itself. A bare `transition-*` takes `micro` and `standard`. The old 100ms and 150ms became `micro`; the dialog (100ms) and the Tool-call card's disclosure (200ms) became `enter`, since DESIGN.md gives opening a surface to `enter`.
- **Why:** one token per use, not one per old number.
- **Alternatives:** a 100ms and a 200ms token; rejected, the difference is not worth two more names.

## The Mascot's box and its drawing are two things

- **Decision:** `Mascot` is the box: placing is the caller's, and it hides from screen readers, lets clicks through, flies on a UI locale switch and says on `data-mascot-reaction` and `data-mascot-trigger` what it's told. What's inside is a `MascotRenderer`, fed by `connectMascotInputs`. Perched, the box stands inside the composer's frame (the perch slot is handed in by the chat screen as `topEdge`), so the phone's collapse rule in `globals.css` hides it. The stand-in's pose is a pure function of the contract's inputs.
- **Why:** the Rive renderer (#112) then replaces the drawing alone, and the browser tests read the box, not how it's drawn.
- **Alternatives:** an imperative renderer interface only, with no component; rejected, the stand-in is React and Rive's runtime is a component too. The Mascot beside the composer's form; rejected, the collapse rule would need a `:has()` inside a `:has()`.

## One Mascot moves between the hero and the composer

- **Decision:** there is one `Mascot`, drawn through a portal into a holder element that moves between two `MascotSlot`s (the hero's and the composer's), whichever `useMascotStage` says is on screen. Until React runs, the occupied slot holds a still copy of its own, so the server's HTML is complete. The hero's slot records the box's place as it leaves, which is where the flight starts from.
- **Why:** the contract's flight and landing are driven by `isHero` changing on a state machine that's already running (#124). A renderer mounted on the composer would only ever see it `false`.
- **Alternatives:** two `Mascot`s with a `layoutId` or a remembered box; rejected, the box would fly but the drawing would be new. One `Mascot` in the composer, placed over the hero with JavaScript; rejected, the first frame wouldn't be complete, and it wouldn't scroll with the hero.

## The stand-in Mascot is shown only on request

- **Decision:** `IS_MASCOT_ART_READY` is `false` until #112, so the hero, the composer and the AI settings have no Mascot. A server started with `SHOW_PLACEHOLDER_MASCOT=1` shows the stand-in: the chat pages read it per request (`config/env.config.ts`) and pass `isMascotEnabled` to `ChatScreen`. The Mascot's specs run against such a server from the same build.
- **Why:** the owner found the stand-in unfit to show (#124), and its behaviour still has to be tested for #112.
- **Alternatives:** skip the Mascot's tests until the art lands; rejected, nothing would guard the swap. A `NEXT_PUBLIC_` variable; rejected, it's fixed at build time, so the browser tests would need a second build.

## Room for the Mascot above the composer

- **Decision:** the Conversation's bottom padding is `3xl`, so at rest nothing sits under the Mascot, and the Queued messages keep its whole height between them and the composer.
- **Why:** it stands over the conversation's last lines and over the Queued messages' Remove buttons otherwise.
- **Alternatives:** a strip of its own above the composer; rejected, it costs 56px at all times.

## What the Mascot may cost at load

- **Decision:** the stand-in eases between poses with CSS transitions and uses `motion` only for what runs on: its loops, the two one-shots and the flight. Loops are whole `transform` and `opacity` keyframes on HTML layers, so the browser runs them off the main thread. A locale switch's flight is measured when `flip` fires (the box starts from the mirror of its new place), not left to `motion`'s `layout`.
- **Why:** measured with Lighthouse on `/en/chat` (#106). `layout` added about 150ms to mobile LCP by measuring at load. `useAnimate` added about 7 KB of script. A `motion` component for each pose layer cost script time at hydration, where a phone doesn't even show the Mascot. SVG and `repeatDelay` loops ran in JavaScript every frame.
- **Alternatives:** `motion` for every layer, with springs; rejected for the cost above. Mounting the drawing after load; rejected, the first frame must be complete.
