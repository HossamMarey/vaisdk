import { MASCOT_PREFERENCE_SCRIPT } from "../constants/mascot-preference.const";

interface MascotPreferenceScriptProps {
  /** The request's, which the Content-Security-Policy asks of an inline script. */
  nonce: string | undefined;
}

/** Goes in the root layout's <head>, where it runs before the first paint. */
export const MascotPreferenceScript = ({
  nonce,
}: MascotPreferenceScriptProps) => (
  <script
    nonce={nonce}
    // The browser hides a nonce from the DOM once it has checked it.
    suppressHydrationWarning
    dangerouslySetInnerHTML={{ __html: MASCOT_PREFERENCE_SCRIPT }}
  />
);
