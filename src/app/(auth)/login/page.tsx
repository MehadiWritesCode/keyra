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

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, KeyRound } from "lucide-react";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "auth_failed"
      ? "Login Failed, try again !"
      : null,
  );

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout title="Sign In" subtitle="Access your secure vault">
      {/* Error */}
      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-950/40 px-4 py-3">
          <p className="text-sm font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        </div>
      )}

      {/* Google Sign In Button */}
      <Button
        onClick={handleGoogleSignIn}
        isLoading={isLoading}
        fullWidth
        icon={<Mail className="w-5 h-5" />}
      >
        Sign in with Google
      </Button>

      {/* Info */}
      <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 px-4 py-3.5">
        <h3 className="font-medium text-sm text-slate-900 dark:text-white mb-1">
          How Keyra works
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Sign in with Google for authentication. Then set your master password
          — it&apos;s never sent to our servers. All vault data stays encrypted.
        </p>
      </div>

      {/* Footer Link — Password Generator */}
      <Link
        href="/generator"
        className="flex items-center justify-center gap-2 text-sm font-medium text-slate-900 dark:text-white hover:underline"
      >
        <KeyRound className="w-4 h-4" />
        Try the Password Generator
      </Link>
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
