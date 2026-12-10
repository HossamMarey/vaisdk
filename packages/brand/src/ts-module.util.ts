import { GENERATED_HEADER } from "./generated-header.const.ts";

/** A generated TypeScript file that exports `value` as a literal-typed const. */
export const toTsModule = (
  name: string,
  typeName: string,
  value: object,
): string =>
  [
    GENERATED_HEADER,
    `export const ${name} = ${JSON.stringify(value, null, 2)} as const;\n`,
    `export type ${typeName} = typeof ${name};\n`,
  ].join("\n");
