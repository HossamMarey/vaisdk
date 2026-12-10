// @vitest-environment jsdom
/** Which Blocks render as the text grows, which the bench page counts. */
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Markdown } from "../index";

afterEach(cleanup);

const collectRenders = () => {
  const renders: [key: number, isLive: boolean][] = [];

  return {
    renders,
    onBlockRender: (key: number, isLive: boolean) => {
      renders.push([key, isLive]);
    },
  };
};

describe("onBlockRender", () => {
  it("reports only the Live block as it grows", () => {
    const { renders, onBlockRender } = collectRenders();
    const { rerender } = render(
      <Markdown
        text={"One.\n\nTwo.\n\nThr"}
        onBlockRender={onBlockRender}
        isStreaming
      />,
    );
    renders.length = 0;

    rerender(
      <Markdown
        text={"One.\n\nTwo.\n\nThree"}
        onBlockRender={onBlockRender}
        isStreaming
      />,
    );

    expect(renders).toEqual([[2, true]]);
  });

  it("reports a Block once more as it becomes final", () => {
    const { renders, onBlockRender } = collectRenders();
    const { rerender } = render(
      <Markdown text="One." onBlockRender={onBlockRender} isStreaming />,
    );
    renders.length = 0;

    rerender(
      <Markdown
        text={"One.\n\nTwo"}
        onBlockRender={onBlockRender}
        isStreaming
      />,
    );

    expect(renders).toEqual([
      [0, false],
      [1, true],
    ]);
  });
});
