import type { Node } from "@tiptap/pm/model";

/** The text of the composer editor's document, which has a paragraph a line. */
export const readEditorText = (doc: Node): string =>
  doc.content.content.map((line) => line.textContent).join("\n");
