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

import { useState } from "react";
import {
  Moon,
  Sun,
  LogOut,
  Lock,
  Settings,
  ShieldCheck,
  KeyRound,
  X,
} from "lucide-react";
import { useTheme } from "../theme/ThemeProvider";
import { useVaultStore } from "@/store/vaultStore";
import Link from "next/link";

interface Props {
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export function MenuSheet({ open, onClose, onLogout }: Props) {
  const { theme, toggleTheme } = useTheme();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const lockVault = useVaultStore((s) => s.lock);

  if (!open) return null;

  const handleConfirmLogout = () => {
    setLogoutConfirmOpen(false);
    onClose();
    onLogout();
  };

  const handleLockVault = () => {
    onClose();
    lockVault();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 fade-in"
        onClick={onClose}
      />
      <div
        className={[
          "fixed z-50 bg-white dark:bg-slate-900",
          "inset-x-0 bottom-0 rounded-t-2xl slide-in-up",
          "sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-16 sm:w-72",
          "sm:rounded-lg sm:border sm:border-slate-200 sm:dark:border-slate-700 sm:shadow-lg",
          "pb-[max(0.5rem,env(safe-area-inset-bottom))]",
        ].join(" ")}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2 sm:hidden">
          <span className="text-xs font-medium text-slate-400 tracking-wide uppercase">
            Menu
          </span>
          <button
            onClick={onClose}
            className="p-1.5 -mr-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-2 py-2">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
          >
            <span className="flex items-center gap-3 text-sm text-slate-900 dark:text-white">
              {theme === "dark" ? (
                <Moon className="w-4 h-4 text-accent-500" />
              ) : (
                <Sun className="w-4 h-4 text-accent-500" />
              )}
              Theme
            </span>
            <span className="flex items-center rounded-full border border-slate-300 dark:border-slate-600 p-0.5 gap-0.5">
              <span
                className={`px-2.5 py-1 rounded-full text-[0.7rem] font-medium transition-colors ${
                  theme === "dark"
                    ? "bg-accent-500 text-white"
                    : "text-slate-400"
                }`}
              >
                Dark
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-[0.7rem] font-medium transition-colors ${
                  theme === "light"
                    ? "bg-accent-500 text-white"
                    : "text-slate-400"
                }`}
              >
                Light
              </span>
            </span>
          </button>

          <div className="divider mx-3.5 my-1" />

          <Link
            href={"/dashboard/settings"}
            onClick={onClose}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors text-sm text-slate-900 dark:text-white"
          >
            <Settings className="w-4 h-4 text-slate-400" />
            Settings
          </Link>

          <Link
            href={"/generator"}
            onClick={onClose}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors text-sm text-slate-900 dark:text-white"
          >
            <KeyRound className="w-4 h-4 text-slate-400" />
            Password generator
          </Link>

          <Link
            href={"/dashboard/security"}
            onClick={onClose}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors text-sm text-slate-900 dark:text-white"
          >
            <ShieldCheck className="w-4 h-4 text-slate-400" />
            Security check
          </Link>

          <div className="divider mx-3.5 my-1" />

          <button
            onClick={handleLockVault}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors text-sm text-slate-900 dark:text-white"
          >
            <Lock className="w-4 h-4 text-slate-400" />
            Lock vault
          </button>

          <button
            onClick={() => setLogoutConfirmOpen(true)}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 active:bg-red-100 dark:active:bg-red-900/30 transition-colors text-sm text-red-600 dark:text-red-400"
          >
            <LogOut className="w-4 h-4" />
            Log out
          </button>
        </div>
      </div>

      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
          onClick={() => setLogoutConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Log out?
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              You&apos;ll need to sign in again to access your vault.
            </p>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setLogoutConfirmOpen(false)}
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmLogout}
                className="flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-medium text-white active:bg-red-700 transition-colors"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
