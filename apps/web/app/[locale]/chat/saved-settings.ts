/** For tests that start in Live mode, without going through the dialog. */
import { GOOD_API_KEY } from "../../api/provider-stand-in";

/** Leaves AI settings in the browser, as a visit that saved a key would. */
export const saveLiveSettings = (
  provider = "google",
  model = "gemini-3.5-flash-lite",
) =>
  window.localStorage.setItem(
    "sahm.ai-settings.v1",
    JSON.stringify({
      state: {
        settings: {
          mode: "live",
          provider,
          apiKey: GOOD_API_KEY,
          model,
          effort: "medium",
        },
      },
      version: 0,
    }),
  );
