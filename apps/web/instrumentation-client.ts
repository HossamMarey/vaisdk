// Next.js runs this in the browser before the app's own code.
import { z } from "zod";

// Zod tries `eval` to see whether it may compile its checks. The
// Content-Security-Policy forbids it, and the browser reports even the try.
z.config({ jitless: true });
