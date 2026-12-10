import type { BlockRenders } from "../types/bench.types";

export interface RenderTally {
  /** One render of the Block with this key. */
  record: (key: number, isLive: boolean) => void;
  /** Every Block that has rendered, in order. */
  read: () => BlockRenders[];
}

/**
 * Counts Block renders. A Block is expected to render while it's the Live block
 * and once more as it becomes final. Any render after that is extra.
 */
export const createRenderTally = (): RenderTally => {
  const blocks = new Map<number, BlockRenders>();
  const finalKeys = new Set<number>();

  return {
    record: (key, isLive) => {
      const block = blocks.get(key) ?? {
        key,
        live: 0,
        finishing: 0,
        extra: 0,
      };

      blocks.set(key, block);

      if (finalKeys.has(key)) {
        block.extra += 1;
      } else if (isLive) {
        block.live += 1;
      } else {
        block.finishing += 1;
      }

      if (isLive) {
        finalKeys.delete(key);
      } else {
        finalKeys.add(key);
      }
    },
    read: () =>
      Array.from(blocks.values(), (block) => ({ ...block })).sort(
        (first, second) => first.key - second.key,
      ),
  };
};
