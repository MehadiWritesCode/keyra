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

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

const sizeStyles = {
  sm: "h-9 px-3.5 text-sm gap-1.5",
  md: "h-11 px-5 text-[0.95rem] gap-2",
  lg: "h-12 px-6 text-base gap-2",
};

const variantStyles: Record<string, string> = {
  primary: `
    bg-accent-500 text-white hover:bg-accent-600 active:bg-accent-700
    shadow-sm hover:shadow-md
  `,
  secondary: `
    bg-transparent text-slate-900 dark:text-white
    border border-slate-300 dark:border-slate-600
    hover:border-accent-500 hover:bg-accent-50 dark:hover:bg-accent-900/20
  `,
  danger: `
    bg-red-600 text-white hover:bg-red-700 active:bg-red-800
    shadow-sm hover:shadow-md
  `,
  ghost: `
    bg-transparent text-slate-500 dark:text-slate-400
    hover:text-slate-900 dark:hover:text-white
    hover:bg-slate-100 dark:hover:bg-slate-800
  `,
};

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  icon,
  fullWidth = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={[
        "relative inline-flex items-center justify-center rounded-full",
        "font-medium tracking-[-0.01em] transition-all duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
        "disabled:opacity-40 disabled:pointer-events-none active:scale-[0.98]",
        sizeStyles[size],
        variantStyles[variant],
        fullWidth ? "w-full" : "",
        className || "",
      ].join(" ")}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <span className="btn-spinner" />}
      {icon && !isLoading && icon}
      {children}
    </button>
  );
}
