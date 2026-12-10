"use client";

import { useEffect, useState } from "react";

/** Counts down from `seconds` to zero, a second at a time. */
export const useCountdown = (seconds: number): number => {
  const [secondsLeft, setSecondsLeft] = useState(seconds);

  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);

    return () => clearTimeout(timer);
  }, [secondsLeft]);

  return secondsLeft;
};
