/**
 * The ring around an `InputGroup` while anything in it has focus, which covers
 * the editor: that isn't one of the group's controls. The last class gives
 * shadcn's own ring, for the controls that are, the same color.
 */
export const FIELD_FRAME_FOCUS_CLASS =
  "focus-within:border-primary focus-within:ring-3 focus-within:ring-accent has-[[data-slot=input-group-control]:focus-visible]:[&:not(:has([popover]_[data-slot=input-group-control]:focus-visible))]:ring-accent";
