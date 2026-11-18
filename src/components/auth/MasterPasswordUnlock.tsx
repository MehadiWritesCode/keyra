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

import { useEffect, useState } from "react";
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
      if (!cancelled) setBiometricAvailable(enrolled && supported);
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

  const handleBiometricUnlock = async () => {
    if (isLockedOut) return;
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
      setError(
        err instanceof Error
          ? err.message
          : "Biometric unlock failed. Use your master password instead.",
      );
    } finally {
      setBiometricLoading(false);
    }
  };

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
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
              Master password
            </label>
            <div className="relative flex items-center">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your master password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                required
                disabled={isLockedOut}
                className="w-full px-0 py-2.5 pr-8 bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-200 focus:outline-none focus:border-blue-500 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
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
            <div className="rounded-lg bg-red-50 dark:bg-red-950/40 px-4 py-3">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            </div>
          )}

          <Button
            type="submit"
            isLoading={loading}
            disabled={isLockedOut}
            fullWidth
          >
            {isLockedOut
              ? `Try again in ${formatLockoutTime(lockoutMs)}`
              : "Unlock"}
          </Button>

          {biometricAvailable && (
            <button
              type="button"
              onClick={handleBiometricUnlock}
              disabled={isLockedOut || biometricLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 h-11 text-[0.95rem] font-medium text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 active:scale-[0.98] transition-all touch-manipulation disabled:opacity-40"
            >
              {biometricLoading ? (
                <span className="btn-spinner" />
              ) : (
                <Fingerprint className="w-4 h-4" />
              )}
              {biometricLoading ? "Verifying…" : "Unlock with biometrics"}
            </button>
          )}
        </form>
      </AuthLayout>

      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
          onClick={() => !loggingOut && setLogoutConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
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
