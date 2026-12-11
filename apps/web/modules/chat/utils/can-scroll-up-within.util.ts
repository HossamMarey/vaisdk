/**
 * Whether something between `target` and `area` can still scroll up, such as a
 * tall diagram. A scroll that starts at `target` goes to that, not to `area`.
 */
export const canScrollUpWithin = (
  target: EventTarget | null,
  area: Element,
): boolean => {
  let element = target instanceof Element ? target : null;

  while (element && element !== area) {
    // `scrollTop` first: it's nearly always 0, and reading styles costs more.
    if (
      element.scrollTop > 0 &&
      /auto|scroll/.test(getComputedStyle(element).overflowY)
    ) {
      return true;
    }
    element = element.parentElement;
  }
  return false;
};
