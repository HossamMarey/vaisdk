/**
 * jsdom has no layout, so it has no `ResizeObserver` either. This one never
 * reports a size; following the Answer is tested in a real browser.
 */
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
