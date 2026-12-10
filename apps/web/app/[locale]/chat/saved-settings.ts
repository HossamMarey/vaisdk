/** For tests that start past the welcome dialog, as a return visit does. */
import { GOOD_API_KEY } from "../../api/provider-stand-in";

const save = (settings: object) =>
  window.localStorage.setItem(
    "sahm.ai-settings.v1",
    JSON.stringify({ state: { settings }, version: 0 }),
  );

/** Leaves AI settings in the browser, as choosing Demo mode would. */
export const saveDemoSettings = () => save({ mode: "demo" });

/** Leaves AI settings in the browser, as a visit that saved a key would. */
export const saveLiveSettings = (
  provider = "google",
  model = "gemini-3.5-flash-lite",
) =>
  save({
    mode: "live",
    provider,
    apiKey: GOOD_API_KEY,
    model,
    effort: "medium",
  });
