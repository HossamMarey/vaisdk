"use client";

import { useEffect, useState } from "react";

import type { ErrorResponse } from "@sahm/shared";

/** Eight hex digits, as the server's are. Works without HTTPS too. */
const createErrorId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(4)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

/**
 * The ID an `unknown` failure is reported by: the server's, or when the failure
 * didn't come with one, one made here and logged as the server logs its own.
 * It lasts as long as the component does.
 */
export const useErrorId = ({
  error,
  errorId,
}: ErrorResponse): string | undefined => {
  const [ownErrorId] = useState(createErrorId);
  const needsOwnId = error === "unknown" && errorId === undefined;

  useEffect(() => {
    if (needsOwnId) {
      console.error("The Answer failed:", ownErrorId);
    }
  }, [needsOwnId, ownErrorId]);

  return needsOwnId ? ownErrorId : errorId;
};
