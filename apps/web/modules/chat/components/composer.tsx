"use client";

import { useState } from "react";

import { Button } from "@/common/components/ui/button";

interface ComposerProps {
  label: string;
  placeholder: string;
  sendLabel: string;
  /** While true, the person can type but not send. */
  isAnswering: boolean;
  onSend: (text: string) => void;
}

export const Composer = ({
  label,
  placeholder,
  sendLabel,
  isAnswering,
  onSend,
}: ComposerProps) => {
  const [draft, setDraft] = useState("");
  const text = draft.trim();
  const canSend = !isAnswering && text !== "";

  return (
    <form
      className="flex items-end gap-sm"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) {
          onSend(text);
          setDraft("");
        }
      }}
    >
      <textarea
        aria-label={label}
        placeholder={placeholder}
        dir="auto"
        rows={3}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="flex-1 resize-none rounded-md border bg-card p-md"
      />
      <Button type="submit" disabled={!canSend}>
        {sendLabel}
      </Button>
    </form>
  );
};
