import {
  Children,
  isValidElement,
  type ComponentProps,
  type ReactNode,
} from "react";

import { useMarkdownBlock } from "@sahm/markdown/react";
import { getDirLang } from "@sahm/shared";

import { Paragraph } from "@/common/components/features/markdown/markdown-components";

import { getLineDirs } from "../utils/get-line-dirs.util";
import { readNodeProse } from "../utils/read-node-prose.util";

/** A line break the person wrote, which `lineBreakHandler` draws as `<br>`. */
const isBreak = (node: ReactNode) => isValidElement(node) && node.type === "br";

/**
 * A paragraph of the person's own Message. One written on several lines gives
 * each line its own direction, as the composer showed it. The first line
 * follows the Block's direction.
 */
export const UserParagraph = (props: ComponentProps<typeof Paragraph>) => {
  const { children } = props;
  const { dir: blockDir } = useMarkdownBlock();
  const nodes = Children.toArray(children);

  if (!nodes.some(isBreak)) {
    return <Paragraph {...props} />;
  }
  const lines: ReactNode[][] = [[]];

  for (const node of nodes) {
    if (isBreak(node)) {
      lines.push([]);
    } else {
      lines.at(-1)?.push(node);
    }
  }
  const dirs = getLineDirs(
    lines.map((line) => readNodeProse(line).trim()),
    { inherited: blockDir },
  );

  return (
    <Paragraph {...props}>
      {lines.map((line, index) => {
        const dir = dirs[index] ?? blockDir;

        return (
          <span
            key={index}
            data-line=""
            dir={dir}
            lang={getDirLang(dir)}
            className="block text-start"
          >
            {line}
          </span>
        );
      })}
    </Paragraph>
  );
};
