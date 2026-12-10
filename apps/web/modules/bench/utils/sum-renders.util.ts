import type { BlockRenders } from "../types/bench.types";

export type RenderTotals = {
  total: number;
  extra: number;
};

/** All the renders of these Blocks, and how many of them were extra. */
export const sumRenders = (blocks: readonly BlockRenders[]): RenderTotals =>
  blocks.reduce(
    (sums, { live, finishing, extra }) => ({
      total: sums.total + live + finishing + extra,
      extra: sums.extra + extra,
    }),
    { total: 0, extra: 0 },
  );
