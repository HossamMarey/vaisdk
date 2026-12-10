import { SendHorizontal, Square } from "lucide-react";

interface ComposerButtonProps {
  sendLabel: string;
  stopLabel: string;
  /** While true, the button stops the Answer instead of sending. */
  isAnswering: boolean;
  canSend: boolean;
}

/**
 * The composer's one button: Send, or Stop while an Answer streams. It stays the
 * same element, so keyboard focus survives the switch.
 */
export const ComposerButton = ({
  sendLabel,
  stopLabel,
  isAnswering,
  canSend,
}: ComposerButtonProps) => (
  <button
    type="submit"
    aria-label={isAnswering ? stopLabel : sendLabel}
    disabled={!isAnswering && !canSend}
    className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-colors duration-150 hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-on-disabled motion-reduce:transition-none"
  >
    {isAnswering ? (
      <Square className="size-md fill-current" aria-hidden="true" />
    ) : (
      <SendHorizontal className="size-lg rtl:-scale-x-100" aria-hidden="true" />
    )}
  </button>
);
