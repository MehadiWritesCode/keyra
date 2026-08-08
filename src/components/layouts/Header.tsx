"use client";

import { useState } from "react";
import Image from "next/image";
import { Search, MoreVertical, X } from "lucide-react";
import { MenuSheet } from "./MenuSheet";

interface Props {
  searchValue?: string;
  onSearchChange?: (v: string) => void;
  onLogout: () => void;
}

export function Header({ searchValue, onSearchChange, onLogout }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
        <div className="h-14 sm:h-16 flex items-center gap-3 px-4 sm:px-6 max-w-7xl mx-auto">
          {!mobileSearchOpen && (
            <a href="/vault" className="flex items-center gap-2 shrink-0">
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
            </a>
          )}

          <div className="hidden sm:flex flex-1 max-w-sm ml-4">
            <div className="relative w-full">
              <Search className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="search"
                placeholder="Search your vault"
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                className="w-full bg-transparent pl-6 pr-2 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 border-0 border-b border-slate-300 dark:border-slate-600 focus:outline-none focus:border-accent-500 transition-colors"
              />
            </div>
          </div>

          {mobileSearchOpen && (
            <div className="flex sm:hidden items-center flex-1 gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                autoFocus
                type="search"
                placeholder="Search your vault"
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                className="flex-1 bg-transparent text-[0.95rem] text-slate-900 dark:text-white placeholder-slate-400 border-0 focus:outline-none"
              />
              <button
                onClick={() => {
                  setMobileSearchOpen(false);
                  onSearchChange?.("");
                }}
                className="p-1.5 text-slate-400"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex-1 sm:hidden" />

          {!mobileSearchOpen && (
            <button
              onClick={() => setMobileSearchOpen(true)}
              className="sm:hidden p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              aria-label="Search"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>
          )}

          <button
            onClick={() => setMenuOpen(true)}
            className="p-2 -mr-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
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
