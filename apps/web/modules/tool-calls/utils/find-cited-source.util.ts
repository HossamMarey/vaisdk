import { SAFE_SOURCE_URL } from "../constants/source.const";
import type { SourceLink } from "../types/tool-call.types";

/**
 * The Source that the marker `[number]` is a Citation of. Without one, the
 * marker is only text.
 */
export const findCitedSource = (
  sources: readonly SourceLink[],
  number: number,
): SourceLink | undefined => {
  const source = sources[number - 1];

  return source && SAFE_SOURCE_URL.test(source.url) ? source : undefined;
};
