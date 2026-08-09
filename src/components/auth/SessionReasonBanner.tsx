"use client";

import { useSearchParams } from "next/navigation";

const MESSAGES: Record<string, string> = {
  "session-expired": "Your session expired. Please sign in again.",
  "session-check-failed":
    "Couldn't verify your session — check your connection and sign in again.",
};

export function SessionReasonBanner() {
  const searchParams = useSearchParams();
  const reason = searchParams.get("reason");

  if (!reason || !MESSAGES[reason]) return null;

  return (
    <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
      {MESSAGES[reason]}
    </div>
  );
}
