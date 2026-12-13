/**
 * A class split into its variants and its utility:
 * `md:hover:p-md` → `md:hover:` and `p-md`. A `:` inside brackets is part of
 * a value.
 * @param {string} className
 */
export const splitClass = (className) => {
  let depth = 0;
  let start = 0;

  for (let index = 0; index < className.length; index += 1) {
    const character = className.charAt(index);
    if (character === "[" || character === "(") depth += 1;
    if (character === "]" || character === ")") depth -= 1;
    if (character === ":" && depth === 0) start = index + 1;
  }

  return {
    variants: className.slice(0, start),
    utility: className.slice(start),
  };
};
