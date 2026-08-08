"use client";

import { ReactNode } from "react";
import { useProfile } from "@/hooks/useProfile";
import { useVaultStore } from "@/store/vaultStore";
import MasterPasswordSetup from "@/components/auth/MasterPasswordSetup";
import MasterPasswordUnlock from "@/components/auth/MasterPasswordUnlock";

interface VaultGateProps {
  children: ReactNode;
}

export function VaultGate({ children }: VaultGateProps) {
  const { profile, loading, needsSetup, refetch } = useProfile();
  const isUnlocked = useVaultStore((s) => s.isUnlocked);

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
        <p className="text-slate-600 dark:text-slate-400">
          সেশন পাওয়া যায়নি — আবার লগইন করুন
        </p>
      </div>
    );
  }

  if (needsSetup) {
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
      <MasterPasswordUnlock
        profile={profile}
        onComplete={() => {
          refetch();
        }}
      />
    );
  }

  return <>{children}</>;
}
