"use client";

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

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Fingerprint } from "lucide-react";
import {
  deriveMasterKey,
  importAesKey,
  base64ToUint8,
} from "@/lib/crypto/deriveKey";
import { decryptData } from "@/lib/crypto/decrypt";
import { useVaultStore } from "@/store/vaultStore";
import type { Profile, VaultKeyPayload } from "@/types/vault";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  getLockoutRemaining,
  recordFailedAttempt,
  clearFailedAttempts,
} from "@/lib/security/unlockAttempts";
import {
  getAutoPromptPreference,
  hasBiometricUnlock,
  isPlatformBiometricAvailable,
  unlockWithBiometric,
} from "@/lib/crypto/biometric";

interface Props {
  profile: Profile;
  onComplete: () => void;
}

function formatLockoutTime(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

export default function MasterPasswordUnlock({ profile, onComplete }: Props) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [lockoutMs, setLockoutMs] = useState(0);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);
  // Guards the automatic biometric prompt so it fires only once per mount
  // (also protects against React StrictMode's double effect run in dev).
  const autoTriedRef = useRef(false);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const [biometricChecked, setBiometricChecked] = useState(false);
  const [autoPrompt, setAutoPrompt] = useState(true);

  const setVaultKey = useVaultStore((s) => s.setVaultKey);
  const router = useRouter();

  // Only offer the biometric shortcut if it's both set up for this account
  // AND this device on this browser (it's a local IndexedDB record, so a
  // fresh browser/device never has it, even if another device does).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [enrolled, supported] = await Promise.all([
        hasBiometricUnlock(profile.id),
        isPlatformBiometricAvailable(),
      ]);
      if (!cancelled) {
        setBiometricAvailable(enrolled && supported);
        setAutoPrompt(getAutoPromptPreference());
        setBiometricChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile.id]);

  // Pick up any lockout already in effect (e.g. the page was refreshed
  // mid-lockout) and tick the countdown down once a second.
  useEffect(() => {
    setLockoutMs(getLockoutRemaining(profile.id));
    const interval = setInterval(() => {
      setLockoutMs((prev) => {
        const remaining = getLockoutRemaining(profile.id);
        return remaining > 0 ? remaining : 0;
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, 1000);
    return () => clearInterval(interval);
  }, [profile.id]);

  const isLockedOut = lockoutMs > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedOut) return;
    setError("");
    setLoading(true);

    try {
      const salt = base64ToUint8(profile.kdf_salt);
      const { rawKey: masterKeyRaw } = await deriveMasterKey(password, salt);
      const masterKey = await importAesKey(masterKeyRaw);

      const payload = await decryptData<VaultKeyPayload>(masterKey, {
        ciphertext: profile.encrypted_vault_key,
        iv: profile.vault_key_iv,
      });

      const vaultKeyRaw = base64ToUint8(payload.vaultKeyRaw);
      const vaultKey = await importAesKey(vaultKeyRaw);

      clearFailedAttempts(profile.id);
      setVaultKey(vaultKey, vaultKeyRaw);
      onComplete();
    } catch {
      const newLockoutMs = recordFailedAttempt(profile.id);
      setLockoutMs(newLockoutMs);
      setError(
        newLockoutMs > 0
          ? `Too many incorrect attempts. Try again in ${formatLockoutTime(newLockoutMs)}.`
          : "Incorrect master password. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricUnlock = async (auto = false) => {
    if (isLockedOut || biometricLoading) return;
    setError("");
    setBiometricLoading(true);
    try {
      const { vaultKey, vaultKeyRaw } = await unlockWithBiometric(profile.id);
      clearFailedAttempts(profile.id);
      setVaultKey(vaultKey, vaultKeyRaw);
      onComplete();
    } catch (err) {
      // Deliberately does NOT count against the password lockout counter —
      // a failed/cancelled biometric prompt isn't a guessed password.
      // For the automatic attempt we stay quiet (e.g. Safari needs a tap, or
      // the user dismissed the prompt) and just leave the button + password.
      if (!auto) {
        setError(
          err instanceof Error
            ? err.message
            : "Biometric unlock failed. Use your master password instead.",
        );
      }
    } finally {
      setBiometricLoading(false);
    }
  };

  // Automatically show the biometric prompt as soon as the unlock screen
  // appears, so the user doesn't have to press the button first.
  // Can be switched off per device in Settings -> Biometric unlock.
  useEffect(() => {
    if (
      !biometricAvailable ||
      !autoPrompt ||
      isLockedOut ||
      autoTriedRef.current
    ) {
      return;
    }
    autoTriedRef.current = true;
    handleBiometricUnlock(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biometricAvailable, autoPrompt]);

  // Focus the password field ONLY when the biometric prompt isn't about to
  // open — otherwise the on-screen keyboard pops up and fights with the
  // system biometric dialog (especially on mobile).
  useEffect(() => {
    if (!biometricChecked) return;
    if (biometricAvailable && autoPrompt) return;
    passwordInputRef.current?.focus();
  }, [biometricChecked, biometricAvailable, autoPrompt]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  };

  return (
    <>
      <AuthLayout
        title="Unlock your vault"
        subtitle={profile.email}
        onLogout={() => setLogoutConfirmOpen(true)}
      >
        {biometricAvailable && (
          <div className="mb-6">
            <Button
              type="button"
              size="lg"
              fullWidth
              disabled={isLockedOut}
              aria-busy={biometricLoading}
              onClick={() => handleBiometricUnlock(false)}
            >
              <span className="relative flex items-center justify-center">
                {biometricLoading && (
                  <span
                    aria-hidden="true"
                    className="absolute inline-flex h-7 w-7 rounded-full bg-white/40 animate-ping"
                  />
                )}
                <Fingerprint
                  aria-hidden="true"
                  className={[
                    "relative w-5 h-5",
                    biometricLoading ? "animate-pulse" : "",
                  ].join(" ")}
                />
              </span>
              {biometricLoading
                ? "Waiting for biometrics…"
                : "Unlock with biometrics"}
            </Button>
            <p className="sr-only" role="status" aria-live="polite">
              {biometricLoading ? "Waiting for biometric verification" : ""}
            </p>

            <div className="mt-6 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs text-slate-400 dark:text-slate-500">
                or use master password
              </span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="master-password"
              className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300"
            >
              Master password
            </label>
            <div className="relative flex items-center">
              <input
                id="master-password"
                ref={passwordInputRef}
                type={showPassword ? "text" : "password"}
                placeholder="Enter your master password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                disabled={isLockedOut}
                className="w-full px-0 py-2.5 pr-8 bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-200 focus:outline-none focus:border-blue-500 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-0 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 dark:bg-red-950/40 px-4 py-3"
            >
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            </div>
          )}

          <Button
            type="submit"
            variant={biometricAvailable ? "secondary" : "primary"}
            isLoading={loading}
            disabled={isLockedOut}
            fullWidth
          >
            {isLockedOut
              ? `Try again in ${formatLockoutTime(lockoutMs)}`
              : "Unlock"}
          </Button>
        </form>
      </AuthLayout>

      {logoutConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
          onClick={() => !loggingOut && setLogoutConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="logout-confirm-title"
              className="text-base font-semibold text-slate-900 dark:text-white"
            >
              Log out?
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              You&apos;ll need to sign in and re-enter your master password to
              access your vault again.
            </p>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setLogoutConfirmOpen(false)}
                disabled={loggingOut}
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmLogout}
                disabled={loggingOut}
                className="flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-medium text-white active:bg-red-700 transition-colors disabled:opacity-60"
              >
                {loggingOut ? "Logging out…" : "Log out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
