import { findInText } from "./find-in-text.util";
import { foldSearchText } from "./fold-search-text.util";

/**
 * What isn't searched inside a Message's Markdown: buttons and headers, and
 * what the renderer marks, such as math, diagrams and Citations.
 */
const SKIPPED = "button, [data-find-skip], [data-math]";

/** Elements whose text is never read together with what's around it. */
const BREAKING =
  "blockquote, h1, h2, h3, h4, h5, h6, hr, li, ol, p, pre, table, tbody, td, th, thead, tr, ul";

/** One run of text that a match can lie in, and the nodes it's made of. */
interface Piece {
  text: string;
  nodes: { node: Text; start: number }[];
}

const read = (node: Node, pieces: Piece[]): void => {
  const piece = pieces.at(-1)!; // `pieces` always has the open one.

  if (node instanceof Text) {
    piece.nodes.push({ node, start: piece.text.length });
    piece.text += node.data;
    return;
  }
  if (!(node instanceof Element) || node.matches(SKIPPED)) {
    return;
  }
  const isBreaking = node.matches(BREAKING);

  if (isBreaking) {
    pieces.push({ text: "", nodes: [] });
  }
  node.childNodes.forEach((child) => read(child, pieces));
  if (isBreaking) {
    pieces.push({ text: "", nodes: [] });
  }
};

/** The node holding the character at `index`, and where it is inside it. */
const locate = ({ nodes }: Piece, index: number) => {
  // The index is inside the text, so some node starts at or before it.
  const { node, start } = nodes.findLast((entry) => entry.start <= index)!;

  return { node, offset: index - start };
};

/**
 * Where `needle`, already folded, is found in a drawn Message, in reading
 * order. It reads what `search-conversation.service.ts` reads from the data.
 */
export const getMatchRanges = (message: Element, needle: string): Range[] => {
  const pieces: Piece[] = [{ text: "", nodes: [] }];

  for (const block of message.querySelectorAll("[data-markdown-block]")) {
    pieces.push({ text: "", nodes: [] });
    read(block, pieces);
  }

  return pieces.flatMap((piece) =>
    findInText(foldSearchText(piece.text), needle).map(({ start, end }) => {
      const from = locate(piece, start);
      const to = locate(piece, end - 1);
      const range = document.createRange();

      range.setStart(from.node, from.offset);
      range.setEnd(to.node, to.offset + 1);
      return range;
    }),
  );
};
