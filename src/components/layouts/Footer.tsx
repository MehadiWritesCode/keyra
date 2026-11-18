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

export function Footer() {
  return (
    <footer className="mt-16">
      <div className="divider" />
      <div className="container-lg py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <p className="text-[0.75rem] text-slate-400">
          Keyra — encrypted on your device, never on ours.
        </p>
        <p className="text-[0.75rem] text-slate-400">
          Design &amp; development by{" "}
          <span className="text-slate-600 dark:text-slate-300 font-medium">
            M. Mehadi Hasan
          </span>
        </p>
      </div>
    </footer>
  );
}
