import { useEffect, useState } from "react";

import { SLEEP_AFTER_MS } from "../constants/mascot.const";

/** True once it has been idle for `SLEEP_AFTER_MS` at a stretch. */
export const useHasDozedOff = (isIdle: boolean): boolean => {
  const [isAsleep, setAsleep] = useState(false);

  useEffect(() => {
    if (!isIdle) {
      return;
    }
    const timer = setTimeout(() => setAsleep(true), SLEEP_AFTER_MS);

    return () => {
      clearTimeout(timer);
      setAsleep(false);
    };
  }, [isIdle]);

  return isAsleep;
};
