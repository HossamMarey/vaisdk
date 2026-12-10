/**
 * Fetches the composer's editor, which is left out of the page's first
 * download. Tests in jsdom replace this, so they type in the plain box.
 */
export const loadComposerEditor = () => import("./composer-editor.service");
