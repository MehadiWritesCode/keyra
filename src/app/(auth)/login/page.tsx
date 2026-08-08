"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, ArrowRight } from "lucide-react";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // TODO: Implement Google OAuth with Supabase
      // const { data, error } = await supabase.auth.signInWithOAuth({
      //   provider: 'google',
      //   options: {
      //     redirectTo: `${window.location.origin}/auth/callback`,
      //   },
      // })
      // if (error) throw error
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout title="Sign In" subtitle="Access your secure vault">
      <div className="space-y-6">
        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <p className="text-sm font-medium text-red-700 dark:text-red-300">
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

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-300 dark:border-slate-600"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              Or continue as
            </span>
          </div>
        </div>

        {/* Demo Mode */}
        <Button
          variant="secondary"
          fullWidth
          onClick={() => {
            // Demo: skip to vault directly
            // In production, this would authenticate with Supabase
            router.push("/dashboard/vault");
          }}
        >
          Demo Mode
        </Button>

        {/* Info Box */}
        <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
          <h3 className="font-semibold text-sm text-blue-900 dark:text-blue-200 mb-1">
            How Keyra works
          </h3>
          <p className="text-xs text-blue-800 dark:text-blue-300 leading-relaxed">
            Sign in with Google for authentication. Then set your master
            password — it`s never sent to our servers. All vault data stays
            encrypted.
          </p>
        </div>

        {/* Footer Link */}
        <p className="text-center text-sm text-slate-600 dark:text-slate-400">
          No account?{" "}
          <Link
            href="/register"
            className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            Create one now
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
