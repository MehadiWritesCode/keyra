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

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { LogOut } from "lucide-react";

interface Props {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onLogout?: () => void;
}

// JS-based breakpoint check — avoids relying on Tailwind's `sm:` media
// queries, which can behave inconsistently across preview/emulator
// environments where the reported CSS viewport width doesn't match the
// visual frame size.
function useIsMobile(breakpointPx = 640) {
  const [isMobile, setIsMobile] = useState(true);

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [breakpointPx]);

  return isMobile;
}

export function AuthLayout({ title, subtitle, children, onLogout }: Props) {
  const isMobile = useIsMobile();

  return (
    <div className="relative min-h-screen flex flex-col bg-white dark:bg-slate-950 overflow-hidden">
      {/* Background depth — desktop only */}
      {!isMobile && (
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.08),transparent_55%)] dark:bg-[radial-gradient(circle_at_50%_0%,rgba(59,130,246,0.12),transparent_55%)]" />
          <div
            className="absolute inset-0 opacity-[0.4] dark:opacity-[0.15]"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.08) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
              maskImage:
                "radial-gradient(ellipse 60% 50% at 50% 40%, black 40%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 60% 50% at 50% 40%, black 40%, transparent 100%)",
            }}
          />
        </div>
      )}

      {/* Top nav */}
      <header
        className={[
          "relative z-10 py-5 flex items-center justify-between",
          isMobile ? "px-4" : "px-6",
        ].join(" ")}
      >
        <div className="flex items-center gap-2">
          <Image
            src="/icons/logo.svg"
            alt="Keyra"
            width={28}
            height={28}
            className="rounded-[8px]"
          />
          <span className="font-semibold text-sm text-slate-900 dark:text-white">
            Keyra
          </span>
        </div>

        {onLogout && (
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {!isMobile && "Log out"}
          </button>
        )}
      </header>

      {/* Main content */}
      <div
        className={[
          "relative z-10 flex-1 flex flex-col items-center justify-center",
          isMobile ? "px-4 py-6" : "px-6 py-10",
        ].join(" ")}
      >
        <div className={isMobile ? "w-full" : "w-full max-w-sm"}>
          <div
            className={
              isMobile
                ? "" // borderless, full-width, flat — no card on mobile
                : "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm dark:shadow-none px-8 py-10"
            }
          >
            <div
              className={[
                "flex flex-col items-center text-center",
                isMobile ? "mb-7" : "mb-8",
              ].join(" ")}
            >
              <Image
                src="/icons/logo.svg"
                alt="Keyra"
                width={isMobile ? 44 : 52}
                height={isMobile ? 44 : 52}
                className="rounded-[14px]"
                priority
              />
              <h1
                className={[
                  "font-semibold tracking-[-0.02em] text-slate-900 dark:text-white mt-4",
                  isMobile ? "text-2xl" : "text-[1.6rem]",
                ].join(" ")}
              >
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed max-w-xs">
                  {subtitle}
                </p>
              )}
            </div>
            <div className="space-y-4">{children}</div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer
        className={[
          "relative z-10 py-6 text-center",
          isMobile ? "px-4" : "px-6",
        ].join(" ")}
      >
        <p className="text-[0.75rem] text-slate-400">
          Design &amp; development by{" "}
          <span className="text-slate-600 dark:text-slate-300 font-medium">
            M. Mehadi Hasan
          </span>
        </p>
      </footer>
    </div>
  );
}
