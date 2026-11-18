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

import { useState } from "react";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  deriveMasterKey,
  generateSalt,
  importAesKey,
  uint8ToBase64,
} from "@/lib/crypto/deriveKey";
import { encryptData } from "@/lib/crypto/encrypt";
import { useVaultStore } from "@/store/vaultStore";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

interface Props {
  userId: string;
  onComplete: () => void;
}

export default function MasterPasswordSetup({ userId, onComplete }: Props) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const setVaultKey = useVaultStore((s) => s.setVaultKey);
  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 12) {
      setError("Master password must be at least 12 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const salt = generateSalt();
      const { rawKey: masterKeyRaw } = await deriveMasterKey(password, salt);
      const masterKey = await importAesKey(masterKeyRaw);

      const vaultKeyRaw = crypto.getRandomValues(new Uint8Array(32));
      const vaultKey = await importAesKey(vaultKeyRaw);

      const wrapped = await encryptData(masterKey, {
        vaultKeyRaw: uint8ToBase64(vaultKeyRaw),
      });

      const { error: dbError } = await supabase
        .from("profiles")
        .update({
          kdf_salt: uint8ToBase64(salt),
          encrypted_vault_key: wrapped.ciphertext,
          vault_key_iv: wrapped.iv,
        })
        .eq("id", userId);

      if (dbError) throw dbError;

      setVaultKey(vaultKey, vaultKeyRaw);
      onComplete();
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your master password"
      subtitle="This password is never stored — if you forget it, your vault cannot be recovered."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
            Master password
          </label>
          <div className="relative flex items-center">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="At least 12 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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

        <Input
          label="Confirm password"
          type={showPassword ? "text" : "password"}
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/40 px-4 py-3">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 px-4 py-3.5">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-slate-500 dark:text-slate-400" />
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Your master password is combined with a unique salt and derived
            locally using Argon2id. It never leaves this device.
          </p>
        </div>

        <Button type="submit" isLoading={loading} fullWidth>
          Create vault
        </Button>
      </form>
    </AuthLayout>
  );
}
