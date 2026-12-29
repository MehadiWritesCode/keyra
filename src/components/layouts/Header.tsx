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
import Image from "next/image";
import Link from "next/link";
import { MoreVertical } from "lucide-react";
import { MenuSheet } from "./MenuSheet";

interface Props {
  onLogout: () => void;
}

export function Header({ onLogout }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
        <div className="h-14 sm:h-16 flex items-center gap-3 px-4 sm:px-6 max-w-7xl mx-auto">
          <Link
            href="/dashboard/vault"
            className="flex items-center gap-2 shrink-0"
          >
            <Image
              src="/icons/logo.svg"
              alt="Keyra"
              width={22}
              height={22}
              className="rounded-[6px]"
              priority
            />
            <span className="font-semibold text-[1.05rem] tracking-[-0.02em] text-slate-900 dark:text-white">
              Keyra
            </span>
          </Link>

          <div className="flex-1" />

          <button
            onClick={() => setMenuOpen(true)}
            className="p-2 -mr-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
            aria-label="Open menu"
          >
            <MoreVertical className="w-[18px] h-[18px]" />
          </button>
        </div>
        <div className="divider" />
      </header>

      <MenuSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onLogout={onLogout}
      />
    </>
  );
}
