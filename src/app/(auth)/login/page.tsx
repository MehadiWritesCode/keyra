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

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";
import { createClient } from "@/lib/supabase/client";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { VaultSealCard } from "@/components/auth/VaultSealCard";

// Shown as a calm notice, not an error: sessions ending is normal.
const SESSION_ENDED = "Your session ended. Sign in again to continue.";

function LoginForm() {
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  // Why the person landed here, set by the auth callback and the proxy.
  const [error, setError] = useState<string | null>(() => {
    if (searchParams.get("error") === "auth_failed")
      return "Sign-in didn’t finish. Please try again.";
    switch (searchParams.get("reason")) {
      case "session-expired":
        return SESSION_ENDED;
      case "session-check-failed":
        return "We couldn’t check your session. Check your connection, then sign in.";
      default:
        return null;
    }
  });

  // Coming back from Google can restore this page from the browser's
  // back/forward cache, with the loading state still set.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => {
      if (e.persisted) setIsLoading(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch (err) {
      console.error(err);
      setError(
        "Couldn’t open Google sign-in. Check your connection and try again.",
      );
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Your keys. Only yours."
      subtitle="Sign in to open your vault."
      aside={<VaultSealCard />}
      footerLinks={
        <>
          <Link href="/generator" className="hover:underline">
            Password generator
          </Link>
          <Link href="/privacy" className="hover:underline">
            Privacy
          </Link>
          <Link href="/terms" className="hover:underline">
            Terms
          </Link>
        </>
      }
    >
      {error && (
        <p
          role={error === SESSION_ENDED ? "status" : "alert"}
          className={`rounded-xl px-4 py-3 text-sm ${
            error === SESSION_ENDED
              ? "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300"
              : "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300"
          }`}
        >
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-slate-300 dark:border-white/15 text-base font-medium hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-60"
      >
        <FcGoogle aria-hidden="true" className="size-5" />
        {isLoading ? "Opening Google…" : "Continue with Google"}
      </button>
      <p className="text-center text-sm text-slate-500 dark:text-slate-400 text-balance">
        New here? You’ll create a master password next. It can’t be recovered,
        so keep it safe.
      </p>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
