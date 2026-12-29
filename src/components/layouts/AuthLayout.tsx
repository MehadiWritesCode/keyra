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
  /** Extra links shown above the author credit. */
  footerLinks?: ReactNode;
  /** Side panel: left of the form on desktop, below it on small screens. */
  aside?: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  children,
  onLogout,
  footerLinks,
  aside,
}: Props) {
  return (
    <div
      className={`min-h-svh flex flex-col bg-white dark:bg-[#0f0f12] text-[#0e223d] dark:text-[#f5f7fb] ${aside ? "lg:grid lg:grid-cols-2 lg:grid-rows-[1fr_auto]" : ""}`}
    >
      <div className="flex-1 flex flex-col px-5 lg:col-start-2 lg:row-start-1">
        <header className="h-16 flex items-center justify-end">
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <LogOut className="size-4" />
              Log out
            </button>
          )}
        </header>

        <main className="flex-1 flex flex-col justify-center w-full max-w-sm mx-auto py-8">
          <div className="text-center">
            <Image
              src="/icons/logo-light.png"
              alt="Keyra"
              width={136}
              height={60}
              priority
              className="mx-auto h-auto dark:hidden"
            />
            <Image
              src="/icons/logo-dark.png"
              alt="Keyra"
              width={136}
              height={60}
              priority
              className="mx-auto h-auto hidden dark:block"
            />
            <h1 className="mt-10 text-2xl font-semibold tracking-tight text-balance">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-base text-slate-500 dark:text-slate-400 text-balance break-words">
                {subtitle}
              </p>
            )}
          </div>
          <div className="mt-8 space-y-4">{children}</div>
        </main>
      </div>

      {aside && (
        <aside className="lg:col-start-1 lg:row-start-1 lg:row-span-2 flex items-center justify-center bg-[#0e223d] dark:bg-[#0b1628] text-white px-5 py-12">
          {aside}
        </aside>
      )}

      <footer className="px-5 py-6 lg:col-start-2 lg:row-start-2 text-center text-xs text-slate-500">
        {footerLinks && (
          <nav className="mb-3 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            {footerLinks}
          </nav>
        )}
        Design &amp; development by{" "}
        <span className="font-medium text-slate-600 dark:text-slate-300">
          M. Mehadi Hasan
        </span>
      </footer>
    </div>
  );
}
