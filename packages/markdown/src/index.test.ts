import { expect, it } from "vitest";

import { PACKAGE_NAME } from "./index";

it("exports its placeholder", () => {
  expect(PACKAGE_NAME).toBe("@sahm/markdown");
});
