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

import { ReactNode } from "react";
import { useProfile } from "@/hooks/useProfile";
import { useVaultStore } from "@/store/vaultStore";
import { useAutoLock } from "@/hooks/useAutoLock";
import MasterPasswordSetup from "@/components/auth/MasterPasswordSetup";
import MasterPasswordUnlock from "@/components/auth/MasterPasswordUnlock";

interface VaultGateProps {
  children: ReactNode;
}

export function VaultGate({ children }: VaultGateProps) {
  const { profile, loading, error, isOffline, needsSetup, refetch } =
    useProfile();
  const isUnlocked = useVaultStore((s) => s.isUnlocked);

  // Active only while the vault is actually unlocked — locks automatically
  // after 5 minutes of inactivity, and re-checks elapsed time the moment a
  // backgrounded/suspended tab becomes visible again.
  useAutoLock(isUnlocked);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="w-8 h-8 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <p className="text-slate-600 dark:text-slate-400">
            {error ?? "Couldn't load your profile. Please sign in again."}
          </p>
          <button
            onClick={refetch}
            className="mt-4 text-sm font-medium text-blue-600 hover:underline"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Setting up the vault for the first time requires a live connection
  // (writing the salt/encrypted key to the server) — can't be done offline.
  if (needsSetup) {
    if (isOffline) {
      return (
        <div className="flex min-h-screen items-center justify-center px-4">
          <div className="text-center max-w-sm">
            <p className="text-slate-600 dark:text-slate-400">
              You&apos;re offline. Vault setup needs an internet connection —
              reconnect and try again.
            </p>
            <button
              onClick={refetch}
              className="mt-4 text-sm font-medium text-blue-600 hover:underline"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }
    return (
      <MasterPasswordSetup
        userId={profile.id}
        onComplete={() => {
          refetch();
        }}
      />
    );
  }

  if (!isUnlocked) {
    return (
      <>
        {isOffline && (
          <div className="fixed top-0 inset-x-0 z-50 bg-amber-500 text-white text-xs font-medium text-center py-1.5">
            You&apos;re offline — showing your saved profile.
          </div>
        )}
        <MasterPasswordUnlock
          profile={profile}
          onComplete={() => {
            refetch();
          }}
        />
      </>
    );
  }

  return (
    <>
      {isOffline && (
        <div className="fixed top-0 inset-x-0 z-50 bg-amber-500 text-white text-xs font-medium text-center py-1.5">
          You&apos;re offline — changes may not sync until you reconnect.
        </div>
      )}
      {children}
    </>
  );
}
