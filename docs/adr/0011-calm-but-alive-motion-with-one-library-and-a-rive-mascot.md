# Calm but alive: one motion library, no smooth scroll or WebGL, and a Rive Mascot

The brand was "calm, precise", with every transition capped at 200ms, and the screen read as still. We move it to "calm but alive". `DESIGN.md` gets Motion tokens (micro about 150ms, enter 250 to 400ms, hero up to about 900ms), and a **Mascot** reacts to typing above the composer. `motion` stays the only animation library. We rejected GSAP, a smooth-scroll engine (Lenis or Locomotive) and WebGL, even though the "awwwards-quality" approach we drew from relies on them. Its quality bar (reduced motion renders final states, a complete first frame, cleanup, no ornamental motion) is kept in our own `alive-ui` skill.

## Considered Options

- **GSAP + ScrollTrigger**: a second animation system next to `motion`, which already gives us `layout` and `AnimatePresence`. Two systems end up animating the same properties.
- **Lenis or Locomotive Scroll**: takes over scrolling, which breaks the virtualised Conversation, stick-to-bottom, Find and saved reading position.
- **Three.js hero**: costs the performance proof that is one of the demo's goals, and a chat has no room for a scene.
- **Mascot as hand-written SVG animated with `motion`**: buildable without an artist, but model-drawn illustration looks weak. **Lottie**: plays fixed clips and reacts poorly to live state. We chose **Rive**, whose state machine takes live inputs and whose one `.riv` file runs on the web and in Expo.

## Consequences

- Durations and easings become Brand tokens, and lint rejects raw ones in `apps/*`, as it does colours.
- The Mascot's state-machine inputs are a contract written before the art. The code ships against a placeholder until the real `.riv` arrives.
- Expo needs a development build for Rive (no Expo Go).
- The Rive runtime is lazy-loaded, and Mascot inputs bypass React state, so typing never re-renders the composer because of it.
