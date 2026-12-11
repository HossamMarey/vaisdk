import { expect, it } from "vitest";

import { MESSAGES } from "./index";

it("names the app in both UI locales", () => {
  expect(MESSAGES.en.app.name).toBe("Sahm");
  expect(MESSAGES.ar.app.name).toBe("سهم");
});
