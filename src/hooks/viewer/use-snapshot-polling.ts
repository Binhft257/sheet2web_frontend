"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export function useSnapshotPolling(
  refetch: (options: { cancelRefetch: boolean }) => Promise<unknown>,
  auto: boolean,
  seconds: number,
  visible: boolean,
  enabled: boolean,
) {
  const flight = useRef<Promise<unknown> | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const reload = useCallback(() => {
    if (flight.current) return flight.current;
    const task = refetch({ cancelRefetch: false });
    flight.current = task;
    void task
      .finally(() => {
        if (flight.current === task) flight.current = null;
      })
      .catch(() => undefined);
    return task;
  }, [refetch]);
  const previouslyVisible = useRef(visible);
  useEffect(() => {
    if (visible && !previouslyVisible.current && enabled) void reload();
    previouslyVisible.current = visible;
  }, [visible, enabled, reload]);
  useEffect(() => {
    if (!auto || !visible || !enabled) return;
    let deadline = Date.now() + seconds * 1000;
    let waiting = false;
    let cancelled = false;
    const timer = setInterval(() => {
      if (waiting) return;
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (!left) {
        waiting = true;
        void reload()
          .finally(() => {
            if (!cancelled) {
              waiting = false;
              deadline = Date.now() + seconds * 1000;
              setRemaining(seconds);
            }
          })
          .catch(() => undefined);
      }
    }, 1000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [auto, visible, enabled, seconds, reload]);
  return {
    reload,
    remainingSeconds:
      auto && visible && enabled ? (remaining ?? seconds) : null,
  };
}
