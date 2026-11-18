/*
 * Keyra - A personal, zero-knowledge password manager
 * Copyright (C) 2026 Md. Mehadi Hasan
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Licensed under the GNU AGPL-3.0-only, with additional terms under
 * Section 7 of the AGPL-3.0. See LICENSE and NOTICE for details.
 *
 * Original Author: Md. Mehadi Hasan
 */

const STORAGE_PREFIX = "keyra:unlock-attempts:";
const MAX_FREE_ATTEMPTS = 5;
const BASE_LOCKOUT_MS = 30_000; // 30s
const MAX_LOCKOUT_MS = 5 * 60_000; // 5 minutes

interface AttemptState {
  count: number;
  lockedUntil: number; // epoch ms; 0 = not locked out
}

function storageKey(profileId: string): string {
  return `${STORAGE_PREFIX}${profileId}`;
}

function read(profileId: string): AttemptState {
  try {
    const raw = localStorage.getItem(storageKey(profileId));
    if (!raw) return { count: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<AttemptState>;
    return { count: parsed.count ?? 0, lockedUntil: parsed.lockedUntil ?? 0 };
  } catch {
    return { count: 0, lockedUntil: 0 };
  }
}

function write(profileId: string, state: AttemptState): void {
  try {
    localStorage.setItem(storageKey(profileId), JSON.stringify(state));
  } catch {}
}

export function getLockoutRemaining(profileId: string): number {
  const state = read(profileId);
  const remaining = state.lockedUntil - Date.now();
  return remaining > 0 ? remaining : 0;
}

export function recordFailedAttempt(profileId: string): number {
  const state = read(profileId);
  const count = state.count + 1;

  if (count <= MAX_FREE_ATTEMPTS) {
    write(profileId, { count, lockedUntil: 0 });
    return 0;
  }

  const backoffSteps = count - MAX_FREE_ATTEMPTS;
  const lockoutMs = Math.min(
    BASE_LOCKOUT_MS * 2 ** (backoffSteps - 1),
    MAX_LOCKOUT_MS,
  );
  const lockedUntil = Date.now() + lockoutMs;
  write(profileId, { count, lockedUntil });
  return lockoutMs;
}

/** Call after a successful unlock — resets the counter for this profile. */
export function clearFailedAttempts(profileId: string): void {
  write(profileId, { count: 0, lockedUntil: 0 });
}
