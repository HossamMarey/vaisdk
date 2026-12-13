// @vitest-environment jsdom
/** Tracks `document.hidden` via `visibilitychange` so looping animations can pause. */
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useDocumentHidden } from "./use-document-hidden";

const setDocumentHidden = (isHidden: boolean) => {
  Object.defineProperty(document, "hidden", {
    configurable: true,
    value: isHidden,
  });
  document.dispatchEvent(new Event("visibilitychange"));
};

afterEach(() => {
  cleanup();
  setDocumentHidden(false);
});

describe("useDocumentHidden", () => {
  it("reflects document.hidden changes on visibilitychange", () => {
    setDocumentHidden(false);
    const { result } = renderHook(() => useDocumentHidden());

    expect(result.current).toBe(false);

    act(() => {
      setDocumentHidden(true);
    });
    expect(result.current).toBe(true);

    act(() => {
      setDocumentHidden(false);
    });
    expect(result.current).toBe(false);
  });
});
