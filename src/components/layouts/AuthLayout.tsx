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

import type { ReactNode } from "react";
import Image from "next/image";
import { LogOut } from "lucide-react";

interface Props {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onLogout?: () => void;
}

export function AuthLayout({ title, subtitle, children, onLogout }: Props) {
  return (
    <div className="relative min-h-svh overflow-hidden flex flex-col bg-white dark:bg-[#0f0f12] text-[#0e223d] dark:text-[#f5f7fb] px-5 sm:px-10">
      {/* Same shapes as the login page */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -right-20 size-64 sm:size-96 rounded-full border-[44px] sm:border-[64px] border-[#1f63e4]" />
        <div className="hidden md:block absolute bottom-24 -left-24 size-64 rounded-full border-[48px] border-[#1b9e75]" />
        <div className="hidden lg:block absolute right-[12%] bottom-[18%] h-40 w-12 rotate-45 rounded-full bg-[#ee6648]" />
      </div>

      <header className="relative z-10 py-5 flex items-center justify-between">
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
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2 rounded-full bg-white dark:bg-[#0f0f12] px-4 py-2.5 text-sm font-semibold"
          >
            <LogOut className="size-4" />
            Log out
          </button>
        )}
      </header>

      <main className="relative z-10 flex-1 flex flex-col justify-center w-full max-w-md mx-auto py-8">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tighter">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-3 text-lg text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        )}
        <div className="mt-8 space-y-4">{children}</div>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-slate-500">
        Design &amp; development by{" "}
        <span className="font-medium text-slate-600 dark:text-slate-300">
          M. Mehadi Hasan
        </span>
      </footer>
    </div>
  );
}
