"use client";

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
      <Header
        onLogout={onLogout}
        searchValue={searchValue}
        onSearchChange={onSearchChange}
      />
      <main className="flex-1 w-full container-lg sm:pt-8">{children}</main>
      <Footer />
    </div>
  );
}
