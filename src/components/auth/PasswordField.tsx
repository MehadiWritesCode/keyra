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

import type { InputHTMLAttributes, Ref } from "react";
import { Eye, EyeOff } from "lucide-react";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  id: string;
  label: string;
  show: boolean;
  /** Pass this to put the show/hide button inside the field. */
  onToggle?: () => void;
  ref?: Ref<HTMLInputElement>;
}

export function PasswordField({
  id,
  label,
  show,
  onToggle,
  ref,
  ...props
}: Props) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium mb-1.5 text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          ref={ref}
          type={show ? "text" : "password"}
          className={`h-12 w-full rounded-xl border border-slate-300 dark:border-white/15 bg-transparent pl-4 ${onToggle ? "pr-12" : "pr-4"} text-base placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-3 focus:ring-blue-500/20 disabled:opacity-50`}
          {...props}
        />
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
