/** A marker still waiting for its other half. */
interface Opener {
  char: string;
  length: number;
}

const SPACE = /\s/;
const PUNCTUATION = /[\p{P}\p{S}]/u;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const DIGIT = /\p{N}/u;

/**
 * A price such as `$5`, `$1,000.50` or `$5k`: a number that nothing mathematical
 * follows.
 */
const PRICE = /^\$\d[\d,.]*(?:[kKmMbB](?!\p{L}))?(?![\p{L}\p{N},.^_\\({])/u;

/**
 * An HTML tag, an address in `<>`, or a bare address up to the punctuation that
 * ends it. Whatever looks like a marker inside one is part of it.
 */
const ADDRESS_OR_TAG =
  /<[A-Za-z/!][^<>]*>|(?:https?:\/\/|www\.)(?:[^\s<`\]]*[^\s<`\]*_~.,:;!?'"])?/y;

/** A Citation marker that is still missing its `]`, such as `[1`. */
const HALF_CITATION = /^\[[1-9]\d*$/;

/** Drops the space at the end, and lines holding nothing but quote markers. */
export const trimLineEnds = (text: string): string =>
  text.replace(/(?:\n[ \t>]*)+$/, "").trimEnd();

/** How many times `text[start]` repeats from `start`. */
const countRun = (text: string, start: number): number => {
  let end = start + 1;

  while (text[end] === text[start]) {
    end += 1;
  }

  return end - start;
};

/** Whether a run of `*`, `_` or `~` can open or close, as CommonMark has it. */
const readFlanks = (text: string, start: number, end: number) => {
  const before = text[start - 1] ?? " ";
  const after = text[end] ?? " ";
  const isLeft =
    !SPACE.test(after) &&
    (!PUNCTUATION.test(after) ||
      SPACE.test(before) ||
      PUNCTUATION.test(before));
  const isRight =
    !SPACE.test(before) &&
    (!PUNCTUATION.test(before) || SPACE.test(after) || PUNCTUATION.test(after));

  // `_` inside a word, as in `snake_case`, is only a letter of it.
  if (text[start] === "_") {
    return {
      canOpen: isLeft && (!isRight || PUNCTUATION.test(before)),
      canClose: isRight && (!isLeft || PUNCTUATION.test(after)),
    };
  }

  // Between two numbers, as in `2*3`, it multiplies them.
  const isProduct = DIGIT.test(before) && DIGIT.test(after);

  return { canOpen: isLeft && !isProduct, canClose: isRight };
};

/** Where a code span's closing run of exactly `length` backticks ends. */
const findCodeEnd = (text: string, from: number, length: number) => {
  for (const match of text.slice(from).matchAll(/`+/g)) {
    if (match[0].length === length) {
      return from + match.index + length;
    }
  }

  return undefined;
};

/** Where a link's address ends, if its closing parenthesis has arrived. */
const findAddressEnd = (text: string, open: number) => {
  let depth = 0;

  for (let index = open; index < text.length; index += 1) {
    if (text[index] === "\\") {
      index += 1;
    } else if (text[index] === "(") {
      depth += 1;
    } else if (text[index] === ")") {
      depth -= 1;
      if (depth === 0) {
        return index + 1;
      }
    }
  }

  return undefined;
};

/** `text` without the `[` at `bracket`, nor the `!` of an image before it. */
const dropBracket = (text: string, bracket: number, end = text.length) =>
  text.slice(0, text[bracket - 1] === "!" ? bracket - 1 : bracket) +
  text.slice(bracket + 1, end);

/**
 * Where the math that a `$` or `$$` at `start` opens ends. `start` itself when
 * it opens none, and undefined while its end hasn't arrived.
 */
const findMathEnd = (text: string, start: number, length: number) => {
  const after = text[start + length] ?? "";

  if (length > 2) {
    return start;
  }
  if (length === 2) {
    const closing = text.indexOf("$$", start + 2);

    if (closing !== -1) {
      return closing + 2;
    }

    return SPACE.test(after) ? start : undefined;
  }
  if (after === "" || SPACE.test(after) || PRICE.test(text.slice(start))) {
    return start;
  }
  // The closing `$` has no space before it and no digit after it.
  const closing = /(?<![\s\\])\$(?!\d)/g;
  closing.lastIndex = start + 1;

  return closing.exec(text) ? closing.lastIndex : undefined;
};

/** Pairs a closing run with the openers it ends. Returns how much it used. */
const close = (openers: Opener[], char: string, length: number): number => {
  let left = length;

  while (left > 0) {
    const index = openers.findLastIndex((opener) => opener.char === char);
    const opener = openers[index];

    if (!opener) {
      break;
    }
    const used = Math.min(left, opener.length);
    left -= used;
    opener.length -= used;
    // Whatever opened inside it and never closed stays as written.
    openers.splice(opener.length > 0 ? index + 1 : index);
  }

  return length - left;
};

/**
 * Repairs the words at the end of a Block: closes what is still open, and hides
 * a marker that nothing follows yet.
 */
export const repairInline = (text: string): string => {
  const openers: Opener[] = [];
  /** Each `[` still open, and how many openers there were before it. */
  const brackets: { index: number; openerCount: number }[] = [];
  let shown = text;
  let index = 0;

  while (index < text.length) {
    const char = text[index]!;

    if (char === "\\") {
      index += 2;
      continue;
    }
    if (char === "`") {
      const length = countRun(text, index);
      const codeEnd = findCodeEnd(text, index + length, length);

      if (codeEnd !== undefined) {
        index = codeEnd;
        continue;
      }
      // Backticks at the end are the start of the closing run.
      const code = text.slice(index + length).replace(/`+$/, "");

      if (code.trim() === "") {
        return repairInline(trimLineEnds(text.slice(0, index)));
      }
      shown = text.slice(0, index + length) + code + "`".repeat(length);
      break;
    }
    ADDRESS_OR_TAG.lastIndex = index;

    if (ADDRESS_OR_TAG.test(text)) {
      index = ADDRESS_OR_TAG.lastIndex;
      continue;
    }
    if (char === "$") {
      const length = countRun(text, index);
      const mathEnd = findMathEnd(text, index, length);

      // The rest is math still being written: plain text, markers and all.
      if (mathEnd === undefined) {
        break;
      }
      index = mathEnd === index ? index + length : mathEnd;
      continue;
    }
    if (char === "[") {
      brackets.push({ index, openerCount: openers.length });
      index += 1;
      continue;
    }
    if (char === "]") {
      const bracket = brackets.pop();

      if (bracket && text[index + 1] === "(") {
        const addressEnd = findAddressEnd(text, index + 1);

        // A half-written link shows only its text.
        if (addressEnd === undefined) {
          return repairInline(
            trimLineEnds(dropBracket(text, bracket.index, index)),
          );
        }
        // Nothing inside a link's text pairs with anything outside it.
        openers.splice(bracket.openerCount);
        index = addressEnd;
        continue;
      }
      index += 1;
      continue;
    }
    if (char !== "*" && char !== "_" && char !== "~") {
      index += 1;
      continue;
    }
    const length = countRun(text, index);
    const end = index + length;
    const isAtEnd = end === text.length;
    const { canOpen, canClose } = readFlanks(text, index, end);
    // Strikethrough takes two tildes; a single one at the end may be the first
    // half of the closing pair.
    const isMarker = char !== "~" || length === 2 || (isAtEnd && length === 1);
    const used = isMarker && canClose ? close(openers, char, length) : 0;

    const isWordEnd =
      char === "_" && LETTER_OR_DIGIT.test(text[index - 1] ?? "");

    if (isAtEnd && used === 0 && isMarker && !isWordEnd) {
      // Nothing follows yet, so there is nothing to format.
      return repairInline(trimLineEnds(text.slice(0, index)));
    }
    if (
      isMarker &&
      canOpen &&
      length > used &&
      (char !== "~" || length === 2)
    ) {
      openers.push({ char, length: length - used });
    }
    index = end;
  }

  const lastBracket = brackets.at(-1);

  // Its number would show for a moment before turning into a chip, so it's
  // hidden until the `]` arrives.
  if (lastBracket && HALF_CITATION.test(text.slice(lastBracket.index))) {
    return repairInline(trimLineEnds(text.slice(0, lastBracket.index)));
  }
  // The text of a link that hasn't got to its `]`. From the last one back, so
  // that the places of the others stay right.
  if (brackets.length > 0) {
    const words = brackets.reduceRight(
      (rest, bracket) => dropBracket(rest, bracket.index),
      text,
    );

    return repairInline(trimLineEnds(words));
  }
  if (openers.length === 0) {
    return shown;
  }
  const closers = openers
    .reverse()
    .map(({ char, length }) => char.repeat(length))
    .join("");

  // A backslash at the end would swallow the first closing marker.
  return shown.replace(/(?<!\\)((?:\\\\)*)\\$/, "$1") + closers;
};
