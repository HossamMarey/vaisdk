import type { Finding, LintReport } from "@google/design.md/linter";

/**
 * design.md reports a DESIGN.md it cannot parse as a clean lint: one warning
 * that belongs to no rule, over an empty design system. Returns that warning as
 * the error it is.
 */
export const findParseError = ({
  designSystem,
  findings,
}: LintReport): Finding | undefined => {
  const [first, ...rest] = findings;
  const isUnparsed =
    designSystem.symbolTable.size === 0 &&
    rest.length === 0 &&
    first?.severity === "warning" &&
    !first.rule;

  return isUnparsed
    ? { severity: "error", message: `Cannot read DESIGN.md: ${first.message}` }
    : undefined;
};
