/** jsdom has no layout, which ProseMirror asks about as it follows the cursor. */
export const stubEditorLayout = () => {
  const noRects = () => [] as unknown as DOMRectList;

  Range.prototype.getClientRects = noRects;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  Object.assign(Text.prototype, { getClientRects: noRects });
  document.elementFromPoint = () => null;
};
