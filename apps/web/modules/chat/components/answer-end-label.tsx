import { CircleSlash, Scissors } from "lucide-react";

import type { AnswerEnd } from "../utils/get-answer-end.util";

interface AnswerEndLabelProps {
  end: AnswerEnd;
  /** Says how the Answer ended, in the UI locale. */
  label: string;
}

const ICONS = { stopped: CircleSlash, "cut-off": Scissors };

/** A small note under an Answer that ended before it was complete. */
export const AnswerEndLabel = ({ end, label }: AnswerEndLabelProps) => {
  const Icon = ICONS[end];

  return (
    <p className="me-xs flex items-center gap-xs font-body-sm text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar">
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {label}
    </p>
  );
};
