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
import { Header } from "./Header";
import { Footer } from "./Footer";

interface Props {
  children: ReactNode;
  onLogout: () => void;
  searchValue?: string;
  onSearchChange?: (v: string) => void;
}

export function DashboardLayout({
  children,
  onLogout,
  searchValue,
  onSearchChange,
}: Props) {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950">
      <Header onLogout={onLogout} />
      <main className="flex-1 w-full container-lg sm:pt-8">{children}</main>
      <Footer />
    </div>
  );
}
