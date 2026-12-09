import { expect, it } from "vitest";

import { APP_NAME } from "./index";

it("names the app in both UI locales", () => {
  expect(APP_NAME).toEqual({ en: "Sahm", ar: "سهم" });
});
