/**
 * Finds the lines of a text, which end in `\n`. Lines are counted from 0, and a
 * line's `\n` belongs to it.
 */
export const indexLines = (text: string) => {
  const breaks = Array.from(text.matchAll(/\n/g), ({ index }) => index);

  /** Which line a place is in. */
  const lineAt = (offset: number): number => {
    let low = 0;
    let high = breaks.length;

    while (low < high) {
      const middle = (low + high) >> 1;

      if ((breaks[middle] ?? 0) < offset) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    return low;
  };

  return {
    lineAt,
    startOf: (line: number): number =>
      line === 0 ? 0 : (breaks[line - 1] ?? 0) + 1,
    /** Where a line ends, before its `\n`. */
    endOf: (line: number): number => breaks[line] ?? text.length,
  };
};
