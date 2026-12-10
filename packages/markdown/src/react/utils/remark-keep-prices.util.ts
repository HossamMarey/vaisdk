import { math } from "micromark-extension-math";
import type { Code, Construct, State } from "micromark-util-types";
import type { Processor } from "unified";
// Declares `micromarkExtensions` on the processor's data.
import type {} from "remark-parse";

const DOLLAR = 36;
const DIGIT = /\p{Nd}/u;

/** `remark-math`'s own inline math, which pairs any two dollar signs. */
const anyDollars = math().text?.[DOLLAR] as Construct;

/**
 * Whether what's between two single `$` is math: no space just inside either
 * one, and no digit after the second. `$$` is always math.
 */
const isMath = (written: string, next: Code) => {
  if (written.startsWith("$$")) {
    return true;
  }
  const isFollowedByDigit =
    next !== null && DIGIT.test(String.fromCharCode(next));

  return !/^\s|\s$/.test(written.slice(1, -1)) && !isFollowedByDigit;
};

const dollarsAroundMath: Construct = {
  ...anyDollars,
  // A name of its own, so that turning off `mathText` leaves this one on.
  name: "mathTextBesidePrices",
  tokenize(effects, ok, nok) {
    const start = this.now();
    const check: State = (next) =>
      isMath(this.sliceSerialize({ start, end: this.now() }), next)
        ? ok(next)
        : nok(next);

    return anyDollars.tokenize.call(this, effects, check, nok);
  },
};

/** Keeps prices as text: `$5 and $10` isn't math. Use it with `remark-math`. */
export function remarkKeepPrices(this: Processor) {
  const data = this.data();

  data.micromarkExtensions = [
    ...(data.micromarkExtensions ?? []),
    {
      disable: { null: ["mathText"] },
      text: { [DOLLAR]: dollarsAroundMath },
    },
  ];
}
