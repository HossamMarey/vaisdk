/** The row of a Message, if the Conversation has it drawn. */
export const findMessageRow = (
  area: HTMLElement,
  messageId: string,
): HTMLElement | undefined =>
  [...area.querySelectorAll<HTMLElement>("[data-message-id]")].find(
    (row) => row.dataset.messageId === messageId,
  );
