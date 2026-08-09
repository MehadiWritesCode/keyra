"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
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

interface Props {
  profile: Profile;
  onComplete: () => void;
}

export default function MasterPasswordUnlock({ profile, onComplete }: Props) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const setVaultKey = useVaultStore((s) => s.setVaultKey);
  const router = useRouter();
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

      setVaultKey(vaultKey);
      onComplete();
    } catch {
      setError("Incorrect master password. Please try again.");
    } finally {
      setLoading(false);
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
                className="w-full px-0 py-2.5 pr-8 bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 transition-colors duration-200 focus:outline-none focus:border-blue-500"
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

          <Button type="submit" isLoading={loading} fullWidth>
            Unlock
          </Button>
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
