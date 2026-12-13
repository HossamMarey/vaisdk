"use client";

import {
  type Ref,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";

import { getDirLang } from "@sahm/shared";

import { useLocale } from "@/common/hooks/use-locale";
import { InputGroupTextarea } from "@/common/components/ui/input-group";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";

import { useComposerEditor } from "../hooks/use-composer-editor";
import { measureBoxCaret } from "../services/measure-box-caret.service";
import type { ComposerCaret } from "../types/composer-caret.interface";
import type { ComposerDraft } from "../types/composer-draft.interface";
import { countChangedCharacters } from "../utils/count-changed-characters.util";
import { getLineDirs } from "../utils/get-line-dirs.util";
import { indexLines } from "../utils/index-lines.util";
import { isImeKey } from "../utils/is-ime-key.util";
import { readBoxSelection } from "../utils/read-box-selection.util";
import { readTextProse } from "../utils/read-text-prose.util";

interface DraftFieldProps {
  ref: Ref<ComposerDraft>;
  label: string;
  placeholder: string;
  /** The draft, as last reported by `onTextChange`. */
  text: string;
  onTextChange: (text: string) => void;
  /** Offered each key first. True means it was dealt with. */
  onKeyDown: (event: KeyboardEvent) => boolean;
  /** For each edit the person makes, which `setText` isn't, with its size. */
  onTyping: (characters: number) => void;
  /** Where the caret is, whenever that may have changed. */
  onCaretChange: (caret: ComposerCaret) => void;
}

const TEXT_CLASS =
  "text-start font-body-md text-body-md leading-body-md tracking-body-md rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar rtl:tracking-body-md-ar";

const BOX_CLASS = "block w-full min-w-0 text-on-surface focus:outline-none";

/**
 * Where the draft is typed: a plain box at first, then the editor in its place,
 * once that has loaded.
 */
export const DraftField = ({
  ref,
  label,
  placeholder,
  text,
  onTextChange,
  onKeyDown,
  onTyping,
  onCaretChange,
}: DraftFieldProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const isComposingRef = useRef(false);
  // The first line, and an empty one, go the way the page does.
  const uiDir = LOCALE_DIRECTIONS[useLocale()];
  const uiDirRef = useRef(uiDir);
  uiDirRef.current = uiDir;

  // What was typed before React started reached the box, but not `onTextChange`.
  const reportEarlyText = useEffectEvent(() => {
    const typed = textareaRef.current?.value;

    if (typed) {
      onTextChange(typed);
    }
  });
  useLayoutEffect(() => reportEarlyText(), []);

  const handleKeyDown = (event: KeyboardEvent): boolean => {
    if (isImeKey(event) || isComposingRef.current) {
      return false;
    }
    return onKeyDown(event);
  };
  const { editor } = useComposerEditor({
    hostRef,
    textareaRef,
    isComposingRef,
    attributes: {
      "data-composer-draft": "",
      "aria-label": label,
      "aria-multiline": "true",
      "aria-placeholder": placeholder,
      class: cn(BOX_CLASS, TEXT_CLASS, "whitespace-break-spaces"),
    },
    paragraphClass: TEXT_CLASS,
    getInheritedDir: () => uiDirRef.current,
    onTextChange,
    onKeyDown: handleKeyDown,
    onTyping,
    onCaretChange,
  });

  // The plain box has one direction: its first line's, as the editor will give
  // it. Once the editor is in, the box is gone and there's nothing to read.
  const [boxDir = uiDir] = editor
    ? []
    : getLineDirs(readTextProse(text), { inherited: uiDir });

  // A language switch changes the direction lines start from, with no edit.
  useLayoutEffect(() => editor?.redraw(), [editor, uiDir]);

  /** The editor reports its own caret, so this is only for the plain box. */
  const reportBoxCaret = () => {
    const box = textareaRef.current;

    if (box) {
      const dirs = getLineDirs(readTextProse(box.value), { inherited: uiDir });
      const { head } = readBoxSelection(box);
      const line = indexLines(box.value).lineAt(head);

      onCaretChange({
        direction: dirs[line] ?? uiDir,
        x: measureBoxCaret(box, head),
      });
    }
  };
  const reportChangedBox = useEffectEvent(reportBoxCaret);
  // Once the editor is in, the box is gone.
  useLayoutEffect(() => reportChangedBox(), [text, uiDir]);

  useImperativeHandle(
    ref,
    () =>
      editor ?? {
        getText: () => textareaRef.current?.value ?? "",
        setText: (next) => {
          if (textareaRef.current) {
            textareaRef.current.value = next;
          }
          onTextChange(next);
        },
        focus: () => textareaRef.current?.focus(),
      },
    [editor, onTextChange],
  );

  return (
    <div data-composer-field="" className="relative min-w-0">
      {editor ? (
        text === "" ? (
          <span
            aria-hidden="true"
            className={cn(
              TEXT_CLASS,
              "pointer-events-none absolute inset-x-0 top-0 truncate text-on-surface-muted",
            )}
          >
            {placeholder}
          </span>
        ) : null
      ) : (
        <InputGroupTextarea
          ref={textareaRef}
          data-composer-draft=""
          aria-label={label}
          placeholder={placeholder}
          dir={boxDir}
          lang={getDirLang(boxDir)}
          rows={2}
          value={text}
          onChange={(event) => {
            const next = event.target.value;

            onTextChange(next);
            onTyping(countChangedCharacters(text, next));
          }}
          // The caret also moves with no edit.
          onSelect={reportBoxCaret}
          onKeyDown={(event) => handleKeyDown(event.nativeEvent)}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={() => {
            isComposingRef.current = false;
          }}
          // Nothing of the box shows: it looks as the editor does.
          className={cn(
            BOX_CLASS,
            TEXT_CLASS,
            "p-0 transition-none placeholder:text-on-surface-muted md:text-base",
          )}
        />
      )}
      <div ref={hostRef} />
    </div>
  );
};
