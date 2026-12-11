/** Scrolls a code block or table sideways or down until the range shows. */
const scrollInside = (range: Range, box: HTMLElement): boolean => {
  const { overflowX, overflowY } = getComputedStyle(box);
  const target = range.getBoundingClientRect();
  const view = box.getBoundingClientRect();
  const { scrollLeft, scrollTop } = box;
  const scrolls = /auto|scroll/;

  if (
    scrolls.test(overflowX) &&
    box.scrollWidth > box.clientWidth &&
    (target.left < view.left || target.right > view.right)
  ) {
    box.scrollLeft +=
      target.left + target.width / 2 - (view.left + view.width / 2);
  }
  if (
    scrolls.test(overflowY) &&
    box.scrollHeight > box.clientHeight &&
    (target.top < view.top || target.bottom > view.bottom)
  ) {
    box.scrollTop +=
      target.top + target.height / 2 - (view.top + view.height / 2);
  }
  return box.scrollLeft !== scrollLeft || box.scrollTop !== scrollTop;
};

/**
 * Brings the range into view inside `area`, in the middle of it unless it's
 * already at least `margin` from both edges. Says whether anything moved.
 */
export const scrollRangeIntoView = (
  range: Range,
  area: HTMLElement,
  margin: number,
): boolean => {
  // jsdom has no layout, so a range has no place there.
  if (typeof range.getBoundingClientRect !== "function") {
    return false;
  }
  let hasMoved = false;

  for (
    let box = range.startContainer.parentElement;
    box && box !== area;
    box = box.parentElement
  ) {
    hasMoved = scrollInside(range, box) || hasMoved;
  }
  const target = range.getBoundingClientRect();
  const view = area.getBoundingClientRect();
  const { scrollTop } = area;

  if (target.top < view.top + margin || target.bottom > view.bottom - margin) {
    area.scrollTop +=
      target.top + target.height / 2 - (view.top + view.height / 2);
  }
  return hasMoved || area.scrollTop !== scrollTop;
};
