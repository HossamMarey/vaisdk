export const CHAT_API_PATH = "/api/chat";

/** The longest rate limit the chat waits out by itself, in seconds. */
export const MAX_AUTO_RETRY_SECONDS = 60;

/** How long the Copy button says it worked. */
export const COPIED_NOTICE_MS = 2000;

/** How long after Stop the buttons in its place ignore clicks. */
export const STOP_CLICK_GUARD_MS = 500;

/**
 * How long the pointer rests on one of the composer's buttons before it's named.
 * A tooltip that opens at once flashes on every Send, and drawing it holds the
 * page up just as the Answer starts.
 */
export const COMPOSER_TOOLTIP_DELAY_MS = 500;

/** This close to the end of the Conversation counts as being there. */
export const AT_BOTTOM_PX = 24;

/** A finger that moves less than this is tapping, not swiping. */
export const SWIPE_MIN_PX = 4;

/** The height a Message is taken to have until it has been drawn once. */
export const ESTIMATED_MESSAGE_PX = 240;

/** How many Messages are drawn beyond each edge of the view. */
export const MESSAGE_OVERSCAN = 4;

/** How long find waits after the Conversation changes before counting again. */
export const FIND_RECOUNT_MS = 100;

/** A match closer to the top or bottom of the view than this is centred. */
export const MATCH_MARGIN_PX = 48;

/** A match that has stayed in view this many frames is there to stay. */
export const REVEAL_SETTLED_FRAMES = 10;

/** After this many frames, find stops trying to bring a match into view. */
export const REVEAL_MAX_FRAMES = 90;
