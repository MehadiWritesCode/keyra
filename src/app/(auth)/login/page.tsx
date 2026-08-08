"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail } from "lucide-react";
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

      {/* Footer Link */}
      <p className="text-center text-sm text-slate-500 dark:text-slate-400">
        No account?{" "}
        <Link
          href="/register"
          className="font-medium text-slate-900 dark:text-white hover:underline"
        >
          Create one now
        </Link>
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
