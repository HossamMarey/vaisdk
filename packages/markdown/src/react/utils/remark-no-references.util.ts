import type { Processor } from "unified";
// Declares `micromarkExtensions` on the processor's data.
import type {} from "remark-parse";

/**
 * Turns off reference-style links and footnotes, so they stay readable text.
 * Their definitions sit in another Block, where this one can't see them.
 */
export function remarkNoReferences(this: Processor) {
  const data = this.data();

  data.micromarkExtensions = [
    ...(data.micromarkExtensions ?? []),
    {
      disable: {
        null: [
          "definition",
          "gfmFootnoteDefinition",
          "gfmFootnoteCall",
          "gfmPotentialFootnoteCall",
        ],
      },
    },
  ];
}
