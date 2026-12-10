export const CHAT_API_PATH = "/api/chat";

/** The longest rate limit the chat waits out by itself, in seconds. */
export const MAX_AUTO_RETRY_SECONDS = 60;

/** How long the Copy button says it worked. */
export const COPIED_NOTICE_MS = 2000;

/** How long after Stop the buttons in its place ignore clicks. */
export const STOP_CLICK_GUARD_MS = 500;

/** This close to the end of the Conversation counts as being there. */
export const AT_BOTTOM_PX = 24;

/** A finger that moves less than this is tapping, not swiping. */
export const SWIPE_MIN_PX = 4;

/** The height a Message is taken to have until it has been drawn once. */
export const ESTIMATED_MESSAGE_PX = 240;

/** How many Messages are drawn beyond each edge of the view. */
export const MESSAGE_OVERSCAN = 4;
