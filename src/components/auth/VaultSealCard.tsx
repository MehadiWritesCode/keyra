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
import { ChevronsLeftRight } from "lucide-react";

// Made-up entries. Each one is stored as a single encrypted block.
const ITEMS = [
  {
    site: "example.com",
    user: "you@example.com",
    color: "#2563eb",
    sealed: "q8Zr1mVtK0pXc7Ne4LbYd2sHaJu5TgW9oRfQ",
  },
  {
    site: "mybank.example",
    user: "savings login",
    color: "#ee6648",
    sealed: "3iBnE6vMxC1kPzS8yD4hA7jLw0XeG2cFqU9r",
  },
  {
    site: "Home Wi-Fi",
    user: "router password",
    color: "#1b9e75",
    sealed: "Nt5VbOm3KsI6pYz1HdR8aJg4mT4sQ8vLx2Nc",
  },
];

const ROW =
  "flex h-[4.5rem] items-center gap-4 rounded-full border px-4 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_8px_24px_rgb(0_0_0/0.12)]";

export function VaultSealCard() {
  // Position of the divider, in percent from the left.
  const [split, setSplit] = useState(56);

  return (
    <figure className="w-full max-w-md text-center">
      <h2 className="text-3xl xl:text-4xl font-semibold tracking-tight text-balance">
        We store your vault. We can’t read it.
      </h2>
      <p className="mt-3 text-base leading-7 text-blue-100">
        Drag to see what our server sees.
      </p>

      <div className="mt-10 flex justify-between px-4 text-sm font-medium">
        <span>On your device</span>
        <span className="text-blue-100">On our server</span>
      </div>

      <div className="relative mt-3 select-none text-left">
        <ul
          className="space-y-3"
          style={{ clipPath: `inset(-1rem ${100 - split}% -1rem -1rem)` }}
        >
          {ITEMS.map((item) => (
            <li
              key={item.site}
              className={`${ROW} border-white/70 bg-white/45 dark:border-white/15 dark:bg-white/[0.08]`}
            >
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-lg font-semibold text-white"
                style={{ backgroundColor: item.color }}
              >
                {item.site[0].toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.site}</span>
                <span className="block truncate text-sm text-blue-100">
                  {item.user}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="pr-2 tracking-widest text-blue-100"
              >
                ••••••
              </span>
            </li>
          ))}
        </ul>

        {/* The same rows as the server holds them: no icon, no names. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 space-y-3"
          style={{ clipPath: `inset(-1rem -1rem -1rem ${split}%)` }}
        >
          {ITEMS.map((item) => (
            <div
              key={item.site}
              className={`${ROW} border-white/25 bg-black/25`}
            >
              <span className="truncate font-mono text-sm text-blue-100">
                {item.sealed}
              </span>
            </div>
          ))}
        </div>

        <input
          type="range"
          min={0}
          max={100}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Compare your view with the server view"
          className="peer absolute inset-0 z-10 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-3 w-0.5 -translate-x-1/2 bg-[#8fb4ff]/70 peer-focus-visible:[&>span]:ring-4 peer-focus-visible:[&>span]:ring-blue-300"
          style={{ left: `${split}%` }}
        >
          <span className="absolute left-1/2 top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#8fb4ff] text-[#0f1d3a] shadow-lg">
            <ChevronsLeftRight className="size-5" />
          </span>
        </div>
      </div>

      <figcaption className="mt-8 text-xs leading-5 text-blue-100">
        Encrypted with AES-256 on your device. Example entries. Your sign-in
        name and email are not encrypted.
      </figcaption>
    </figure>
  );
}
