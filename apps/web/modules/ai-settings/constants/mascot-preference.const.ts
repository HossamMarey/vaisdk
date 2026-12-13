import { AI_SETTINGS_STORAGE_KEY } from "./ai-settings-storage.const";

/** On <html> while the Mascot is turned off. `globals.css` hides it there. */
export const MASCOT_OFF_ATTRIBUTE = "data-mascot-off";

/**
 * Marks <html> before anything is painted, so the Mascot in the server's HTML
 * is never seen by a person who turned it off. It's inline in <head>, ahead of
 * the app's own scripts, so it reads what `persist` saved by itself.
 */
export const MASCOT_PREFERENCE_SCRIPT = `try{if(JSON.parse(localStorage.getItem(${JSON.stringify(
  AI_SETTINGS_STORAGE_KEY,
)})).state.mascotEnabled===false)document.documentElement.setAttribute(${JSON.stringify(
  MASCOT_OFF_ATTRIBUTE,
)},"")}catch{}`;
