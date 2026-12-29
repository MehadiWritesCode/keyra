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

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { createClient } from "@/lib/supabase/client";

/** Live preview of zero-knowledge: encrypts in the browser, sends nothing. */
function SealDemo() {
  const [text, setText] = useState("");
  const [sealed, setSealed] = useState("");
  const keyRef = useRef<CryptoKey | null>(null);

  useEffect(() => {
    if (!text) return;
    let stale = false;
    const seal = async () => {
      // A throwaway key for this preview only, never the user's vault key.
      keyRef.current ??= await crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt"],
      );
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        keyRef.current,
        new TextEncoder().encode(text),
      );
      if (!stale) setSealed(btoa(String.fromCharCode(...new Uint8Array(data))));
    };
    seal().catch(() => {
      if (!stale) setSealed("Preview needs HTTPS or localhost.");
    });
    return () => {
      stale = true;
    };
  }, [text]);

  return (
    <section className="w-full rounded-[2rem] border-2 border-slate-200 dark:border-white/10 bg-white dark:bg-[#17171c] p-6 sm:p-8">
      <label htmlFor="seal" className="block text-lg font-semibold">
        Try it: write a secret
      </label>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Use a made-up one. It stays on this page.
      </p>
      <input
        id="seal"
        value={text}
        maxLength={60}
        autoComplete="off"
        spellCheck={false}
        placeholder="My cat’s name is Mimi"
        onChange={(e) => setText(e.target.value)}
        className="mt-4 h-14 w-full rounded-2xl bg-slate-100 dark:bg-white/[0.07] px-5 text-base"
      />
      <p className="mt-6 flex items-center gap-2 text-sm font-semibold text-[#1b9e75]">
        <LockKeyhole className="size-4" />
        What our server would see
      </p>
      <output
        htmlFor="seal"
        className="mt-2 block min-h-24 break-all font-mono text-sm leading-6 text-slate-500 dark:text-slate-400"
      >
        {text ? sealed : "Start typing and watch it turn unreadable."}
      </output>
    </section>
  );
}

function LoginForm() {
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "auth_failed"
      ? "Sign-in didn’t finish. Please try again."
      : null,
  );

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

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });

    if (error) {
      setError(error.message);
      setIsLoading(false);
    }
  };

  return (
    <main className="relative min-h-svh overflow-hidden flex flex-col bg-white dark:bg-[#0f0f12] text-[#0e223d] dark:text-[#f5f7fb] px-5 sm:px-10">
      {/* Oversized shapes in the logo's rounded style */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -right-20 size-64 sm:size-96 rounded-full border-[44px] sm:border-[64px] border-[#1f63e4]" />
        <div className="hidden md:block absolute bottom-24 -left-24 size-64 rounded-full border-[48px] border-[#1b9e75]" />
      </div>

      <header className="relative py-5">
        <Image
          src="/icons/logo-light.png"
          alt="Keyra"
          width={120}
          height={53}
          priority
          className="h-auto dark:hidden"
        />
        <Image
          src="/icons/logo-dark.png"
          alt="Keyra"
          width={120}
          height={53}
          priority
          className="h-auto hidden dark:block"
        />
      </header>

      <div className="relative flex-1 grid content-center items-center gap-10 lg:grid-cols-2 lg:gap-20 w-full max-w-5xl mx-auto py-8">
        <div className="w-full max-w-md mx-auto">
          <h1 className="text-[clamp(2.25rem,10vw,3.75rem)] font-bold leading-[1.05] tracking-tighter">
            Your keys.
            <br />
            <span className="text-[#ee6648]">Only</span> yours.
          </h1>
          <p className="mt-4 mb-8 max-w-sm text-lg text-slate-500 dark:text-slate-400">
            Sign in with Google, then open your vault with a master password
            only you know.
          </p>

          {error && (
            <p
              role="alert"
              className="mb-4 rounded-2xl bg-red-50 dark:bg-red-950/50 px-5 py-3 text-sm text-red-600 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="flex h-14 w-full items-center justify-center gap-3 rounded-full bg-[#1f63e4] text-base font-semibold text-white hover:bg-[#1a54c4] disabled:opacity-60"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-white">
              <FcGoogle aria-hidden="true" className="size-5" />
            </span>
            {isLoading ? "Opening Google…" : "Sign in with Google"}
          </button>
          <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
            New here? You’ll create your master password after signing in. Keep
            it safe, because it can’t be recovered.
          </p>
        </div>

        <div className="w-full max-w-md mx-auto">
          <SealDemo />
        </div>
      </div>

      <footer className="relative flex flex-wrap justify-center gap-x-6 gap-y-2 py-5 text-sm text-slate-500">
        <Link href="/generator" className="hover:underline">
          Password generator
        </Link>
        <Link href="/privacy" className="hover:underline">
          Privacy
        </Link>
        <Link href="/terms" className="hover:underline">
          Terms
        </Link>
        <p className="w-full text-center text-xs">
          Design &amp; development by{" "}
          <span className="font-medium text-slate-600 dark:text-slate-300">
            M. Mehadi Hasan
          </span>
        </p>
      </footer>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
