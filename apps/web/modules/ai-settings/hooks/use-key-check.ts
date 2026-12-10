"use client";

import { useEffect, useRef, useState } from "react";

import type { ProviderErrorCode, ProviderId } from "@sahm/shared";

import { checkApiKey } from "../services/check-api-key.service";

interface UseKeyCheckResult {
  isChecking: boolean;
  /** Why the last check failed. */
  errorCode: ProviderErrorCode | undefined;
  /** Resolves to true if the key works, false if not or if cancelled. */
  check: (provider: ProviderId, apiKey: string) => Promise<boolean>;
  /** Ends a running check, and forgets why the last one failed. */
  cancel: () => void;
}

/** Tests an API key. A check still running when this unmounts is cancelled. */
export const useKeyCheck = (): UseKeyCheckResult => {
  const [isChecking, setIsChecking] = useState(false);
  const [errorCode, setErrorCode] = useState<ProviderErrorCode>();
  const runningRef = useRef<AbortController>(null);

  useEffect(() => () => runningRef.current?.abort(), []);

  const check = async (provider: ProviderId, apiKey: string) => {
    const running = new AbortController();
    runningRef.current = running;
    setIsChecking(true);
    setErrorCode(undefined);

    const failure = await checkApiKey({
      provider,
      apiKey,
      signal: running.signal,
    });

    if (running.signal.aborted) {
      return false;
    }
    setIsChecking(false);
    setErrorCode(failure);
    return failure === undefined;
  };

  const cancel = () => {
    runningRef.current?.abort();
    setIsChecking(false);
    setErrorCode(undefined);
  };

  return { isChecking, errorCode, check, cancel };
};
