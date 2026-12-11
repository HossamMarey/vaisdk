import type { TextDir } from "./text-dir.types";

/** The `lang` that goes with a direction: right to left is Arabic. */
export const getDirLang = (dir: TextDir): "ar" | "en" =>
  dir === "rtl" ? "ar" : "en";
