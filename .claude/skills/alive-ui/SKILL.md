---
name: alive-ui
description: Sahm's bar for UI work, "calm but alive". Use before designing, building or restyling anything a person sees, or adding any animation, transition, pointer effect or Mascot reaction.
---

# Alive UI

Sahm is **calm but alive** (ADR 0011): a few signature moments, quiet everywhere else. `DESIGN.md` holds the values and what each is for. This skill holds what they can't tell you: the bar, the traps and the order of work. Where `gemini-frontend-design` disagrees with either (timings, curves, `dir="auto"`, canvas or scroll-driven scenes), `DESIGN.md` and this file win.

## Steps

1. **Read** `DESIGN.md`: Motion, Components and Do's and Don'ts.
2. **Write the direction brief** before the first edit, and put it in the PR body:
   - **Idea**: what this screen should make a person feel or understand, in one sentence.
   - **Focal moment**: the one thing that draws the eye. Everything else stays quiet.
   - **Motion story**: each thing that moves, what sets it off, what the movement explains, and its token.
   - **Reduced-motion plan**: the final state of every item in the motion story.
3. **Build** to the rules below.
4. **Check** every item in the motion story in Arabic and English, under `prefers-reduced-motion: reduce`, by touch and by keyboard. Done when each shows its planned final state under reduced motion, has a Playwright test for that in `apps/web/e2e/`, and `pnpm lint` passes.

## Motion stack

- `motion` (or a CSS transition) moves the UI. **Rive** draws the **Mascot** only, lazy-loaded after first paint.
- Scrolling stays native: GSAP, smooth-scroll libraries and WebGL are out (ADR 0011). A takeover of the scroll breaks the virtualised **Conversation**, stick-to-bottom, Find and the saved reading position.
- The web is silent.

## Motion tokens

| What | Tailwind | `motionTokens` from `@sahm/brand/motion` |
| --- | --- | --- |
| Durations | `duration-micro`, `duration-enter`, `duration-hero`, `duration-loop` | `durations.micro`, `.enter`, `.hero`, `.loop` (seconds) |
| Stagger | `delay-stagger` | `durations.stagger` |
| Easings | `ease-standard`, `ease-enter`, `ease-exit` | `easings.standard`, `.enter`, `.exit` |
| Springs | none | `springs.snappy`, `.gentle`, `.flight`, each taken whole |

A bare `transition-*` already takes `micro` and `standard`. In a `style`, use the variables (`--transition-duration-enter`, `--transition-delay-stagger`, `--ease-enter`). A loop at a constant rate is `linear`. React Native reads the same values from `tokens.motion`.

Lint (`motion/tokens-only`) reads one TypeScript or JavaScript file at a time: check `.css` files and values passed between files yourself.

## Quality bar

**Reduced motion renders the final state at once.** Not a shorter or slower version.

- CSS: `motion-reduce:transition-none` and `motion-reduce:animate-none`.
- `motion`: branch on `useReducedMotion()` from `@/common/hooks/use-reduced-motion`, and give **every** change `transition={{ duration: 0 }}` (or render the final state directly). Add `initial={false}` too where something is on screen at mount; on its own it only skips the first animation, so later `animate` changes still run. `MotionConfig reducedMotion="user"` still fades, so it falls short.
- A spring or loop already running has to be stopped when the preference turns on.

**The first frame is complete without JavaScript.** The server HTML shows everything. `initial={{ opacity: 0 }}` writes a hidden style into that HTML, so anything there on load takes `initial={false}` or a CSS animation. Animation never holds up reading or typing.

**Pointer effects are additive.** The screen is whole and every action reachable with no pointer effect at all:

- Touch has no hover.
- Keyboard focus (`focus-visible`) gets what the pointer gets, where it carries meaning.
- On window blur, `pointercancel` or a hidden tab, the effect returns to rest, and loops pause while hidden.

**Clean up everything**: each listener, animation frame, timer, observer, subscription and running animation is removed or stopped in its effect's cleanup.

Move `transform` and `opacity`, and name the properties a transition changes.

## Arabic motion

- Split text by **word**. A split letter breaks Arabic shaping.
- Staggers start at **inline-start**, the right in Arabic.
- Slides, sweeps and flights enter from inline-start and **mirror in RTL**. CSS takes `rtl:` variants. `motion`'s `x` is physical, so flip its sign from the direction of the **UI locale**: `useLocale()` from `@/common/hooks/use-locale`, looked up in `LOCALE_DIRECTIONS`.
- Leave `letter-spacing` still on Arabic.

## Streaming and state

- While an **Answer** streams, **only the Live block re-renders** (ADR 0004). Motion keeps it so: animate the caret and waiting states in CSS, and keep `layout` and `AnimatePresence` off **Blocks** and the Message list.
- An entrance plays **when a thing arrives, not when it mounts**. The Message list is virtualised, so a Message remounts each time it is scrolled back into view.
- Rows of that list are measured: animate `transform` and `opacity`, since a moving height fights stick-to-bottom.
- A **UI locale** switch never remounts (ADR 0010): animate the mounted element, with no `key={locale}`.

## The Mascot

`docs/mascot-contract.md` names its inputs, reactions and priorities. Feed them through `createMascotSignals` from `@/modules/mascot`, outside React state, so typing never re-renders the composer because of it. It takes signals, never the text. It is `aria-hidden`, holds its still pose under reduced motion, and hides while the phone composer is collapsed.

## Rejected

Every mark on screen has a job. These have none, so they stay out:

| Out | Instead |
| --- | --- |
| Generic gradient blobs | The surface tokens and hairlines |
| Glass everywhere | Solid surfaces; elevation for floating layers only |
| Ornamental bento grids | A layout that follows the content's order |
| Fake testimonials, invented numbers, "award-winning" claims | Real content and honest assets |
| Motion with no narrative role | Motion that says where a thing came from, what changed or what is still working |
