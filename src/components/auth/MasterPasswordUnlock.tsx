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

interface Props {
  profile: Profile;
  onComplete: () => void;
}

export default function MasterPasswordUnlock({ profile, onComplete }: Props) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const setVaultKey = useVaultStore((s) => s.setVaultKey);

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

  return (
    <AuthLayout title="Unlock your vault" subtitle={profile.email}>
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
              className="w-full px-4 py-2.5 pr-11 rounded-lg bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 transition-all duration-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:focus:border-blue-500 dark:focus:ring-blue-500/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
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
  );
}
