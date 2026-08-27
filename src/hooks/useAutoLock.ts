"use client";

import { useEffect, useRef } from "react";
import { useVaultStore } from "@/store/vaultStore";

const IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
const ACTIVITY_EVENTS = [
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
  "wheel",
] as const;

export function useAutoLock(enabled: boolean) {
  const lock = useVaultStore((s) => s.lock);
  const lastActivityRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const clearTimer = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };

    const scheduleLock = () => {
      clearTimer();
      timeoutRef.current = setTimeout(() => {
        lock();
      }, IDLE_TIMEOUT_MS);
    };

    const registerActivity = () => {
      lastActivityRef.current = Date.now();
      scheduleLock();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const elapsed = Date.now() - lastActivityRef.current;
        if (elapsed >= IDLE_TIMEOUT_MS) {
          lock();
        } else {
          scheduleLock();
        }
      }
    };

    lastActivityRef.current = Date.now();
    scheduleLock();

    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, registerActivity, { passive: true }),
    );
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearTimer();
      ACTIVITY_EVENTS.forEach((event) =>
        window.removeEventListener(event, registerActivity),
      );
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled, lock]);
}
