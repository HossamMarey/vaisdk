import { AI_SETTINGS_STORAGE_KEY } from "./ai-settings-storage.const";

/** On <html> while the Mascot is turned off. `globals.css` hides it there. */
export const MASCOT_OFF_ATTRIBUTE = "data-mascot-off";

/** On <html> once JS runs, so no-JS first paint stays at rest without opacity-0 keyframes. */
export const JS_READY_ATTRIBUTE = "data-js";

/**
 * Marks <html> before anything is painted: sets `data-js` so CSS entrance
 * animations run only when JS is enabled, and marks `data-mascot-off` so the
 * Mascot in the server's HTML is never seen by a person who turned it off.
 * It's inline in <head>, ahead of the app's own scripts, so it reads what
 * `persist` saved by itself.
 */
export const MASCOT_PREFERENCE_SCRIPT = `document.documentElement.setAttribute(${JSON.stringify(
  JS_READY_ATTRIBUTE,
)},"");try{if(JSON.parse(localStorage.getItem(${JSON.stringify(
  AI_SETTINGS_STORAGE_KEY,
)})).state.mascotEnabled===false)document.documentElement.setAttribute(${JSON.stringify(
  MASCOT_OFF_ATTRIBUTE,
)},"")}catch{}`;
