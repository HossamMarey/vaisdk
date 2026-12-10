/**
 * Told about each render of a Block, once it's on screen: the Block's key, and
 * whether it was drawn as the Live block.
 */
export type BlockRenderListener = (key: number, isLive: boolean) => void;
