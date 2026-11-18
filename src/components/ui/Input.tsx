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

import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  monospace?: boolean;
}

export function Input({
  label,
  error,
  helperText,
  icon,
  monospace,
  className,
  id,
  type = "text",
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className={`block text-[0.8rem] font-medium mb-1.5 tracking-wide ${
            error
              ? "text-red-600 dark:text-red-400"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          {label}
        </label>
      )}

      <div className="relative">
        {icon && (
          <div className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </div>
        )}

        <input
          id={inputId}
          type={type}
          className={[
            "w-full bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500",
            "py-2.5 text-[0.95rem] border-0 border-b",
            error ? "border-red-500" : "border-slate-300 dark:border-slate-600",
            "focus:outline-none focus:border-accent-500",
            "transition-colors duration-200",
            "disabled:opacity-40 disabled:cursor-not-allowed",
            monospace ? "font-mono" : "",
            icon ? "pl-7" : "",
            className || "",
          ].join(" ")}
          {...props}
        />
      </div>

      {error && (
        <p className="mt-1.5 text-[0.8rem] font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p className="mt-1.5 text-[0.8rem] text-slate-400">{helperText}</p>
      )}
    </div>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export function Textarea({
  label,
  error,
  helperText,
  className,
  id,
  ...props
}: TextareaProps) {
  const textareaId = id || label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={textareaId}
          className={`block text-[0.8rem] font-medium mb-1.5 tracking-wide ${
            error
              ? "text-red-600 dark:text-red-400"
              : "text-slate-500 dark:text-slate-400"
          }`}
        >
          {label}
        </label>
      )}

      <textarea
        id={textareaId}
        className={[
          "w-full bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500",
          "py-2.5 text-[0.95rem] border-0 border-b resize-none min-h-24",
          error ? "border-red-500" : "border-slate-300 dark:border-slate-600",
          "focus:outline-none focus:border-accent-500",
          "transition-colors duration-200",
          className || "",
        ].join(" ")}
        {...props}
      />

      {error && (
        <p className="mt-1.5 text-[0.8rem] font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p className="mt-1.5 text-[0.8rem] text-slate-400">{helperText}</p>
      )}
    </div>
  );
}
