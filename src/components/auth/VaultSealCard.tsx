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

import { useEffect, useRef, useState } from "react";
import { LockKeyhole, LockKeyholeOpen } from "lucide-react";

// A made-up entry. Both views are 4 lines of 26 characters, so one can turn
// into the other in place. The server keeps a whole item as one encrypted
// block, which is why the sealed view has no field names.
const WIDTH = 26;
const block = (lines: string[]) => lines.map((l) => l.padEnd(WIDTH)).join("");

const OPEN = block([
  "Site      example.com",
  "Username  you@example.com",
  "Password  maple-river-42!",
  "Note      recovery: 8813",
]);
const SEALED = block([
  "q8Zr1mVtK0pXc7Ne4LbYd2sHaJ",
  "u5TgW9oRfQ3iBnE6vMxC1kPzS8",
  "yD4hA7jLw0XeG2cFqU9rNt5VbO",
  "m3KsI6pYz1HdR8aJgT4oWlE0==",
]);

const views = [
  { sealed: false, label: "On your device" },
  { sealed: true, label: "On our server" },
];

export function VaultSealCard() {
  const [sealed, setSealed] = useState(false);
  // How many characters, from the start, show the sealed text.
  const [cursor, setCursor] = useState(0);
  const touched = useRef(false);

  // Seal once on its own, so the point is visible without any clicking.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => {
      if (!touched.current) setSealed(true);
    }, 1600);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const target = sealed ? OPEN.length : 0;
    const instant = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = setInterval(() => {
      setCursor((c) => {
        const next = instant
          ? target
          : c < target
            ? Math.min(c + 3, target)
            : Math.max(c - 3, target);
        if (next === target) clearInterval(timer);
        return next;
      });
    }, 16);
    return () => clearInterval(timer);
  }, [sealed]);

  const text = SEALED.slice(0, cursor) + OPEN.slice(cursor);
  const Icon = sealed ? LockKeyhole : LockKeyholeOpen;

  return (
    <figure className="w-full max-w-sm">
      <div className="rounded-3xl bg-white/[0.06] ring-1 ring-white/10 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span
            className={`flex size-10 items-center justify-center rounded-full transition-colors duration-500 ${sealed ? "bg-[#1b9e75]" : "bg-[#ee6648]"}`}
          >
            <Icon aria-hidden="true" className="size-5 text-white" />
          </span>
          <p className="font-semibold">
            {sealed ? "Sealed before it leaves" : "Readable only to you"}
          </p>
        </div>

        <pre
          aria-hidden="true"
          className={`mt-5 h-24 overflow-hidden font-mono text-[0.8rem] leading-6 transition-colors duration-500 ${sealed ? "text-[#6fd6b4]" : "text-white"}`}
        >
          {[0, 1, 2, 3]
            .map((i) => text.slice(i * WIDTH, (i + 1) * WIDTH))
            .join("\n")}
        </pre>
        <p className="sr-only">
          {sealed
            ? "Our server stores this example entry as unreadable text."
            : "Example entry: site, username, password and note are readable."}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-black/30 p-1">
          {views.map((v) => (
            <button
              key={v.label}
              type="button"
              aria-pressed={sealed === v.sealed}
              onClick={() => {
                touched.current = true;
                setSealed(v.sealed);
              }}
              className={`h-10 rounded-full text-sm font-medium transition-colors ${sealed === v.sealed ? "bg-white text-[#0e223d]" : "text-white/70 hover:text-white"}`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>
      <figcaption className="mt-4 text-center text-xs leading-5 text-white/60">
        Example entry. Passwords and notes are encrypted on your device. Your
        sign-in email is not.
      </figcaption>
    </figure>
  );
}
