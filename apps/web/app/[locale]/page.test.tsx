import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import HomePage from "./page";

it.each([
  ["en", "Sahm"],
  ["ar", "سهم"],
])("shows the app name in the %s UI locale", async (locale, name) => {
  const page = await HomePage({ params: Promise.resolve({ locale }) });

  expect(renderToStaticMarkup(page)).toContain(`<h1>${name}</h1>`);
});
