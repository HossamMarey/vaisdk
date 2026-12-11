/** Takes the Conversation to a Message that may not be on the page. */
export interface MessageScroller {
  /** Scrolls to where the Message is, which draws it. */
  scrollToMessage: (id: string) => void;
  /** Ends that scroll, so that something else can place the view. */
  stop: () => void;
}
