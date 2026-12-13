/**
 * How many characters an edit changed: the longer of what was taken out and
 * what was put in, between the parts both texts share. So a paste, or a word an
 * input method rewrites, counts its characters rather than being one edit.
 */
export const countChangedCharacters = (
  before: string,
  after: string,
): number => {
  const shortest = Math.min(before.length, after.length);
  let start = 0;

  while (start < shortest && before[start] === after[start]) {
    start++;
  }
  let end = 0;

  while (
    end < shortest - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  ) {
    end++;
  }

  return Math.max(before.length, after.length) - start - end;
};
