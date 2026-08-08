import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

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
  const baseStyles = `
    inline-flex items-center justify-center gap-2
    font-medium rounded-lg transition-all duration-200
    focus:outline-none focus:ring-2 focus:ring-offset-2
    disabled:opacity-50 disabled:cursor-not-allowed
  `;

  const sizeStyles = {
    sm: "px-3 py-2 text-sm",
    md: "px-4 py-2.5 text-base",
    lg: "px-6 py-3 text-lg",
  };

  const variantStyles = {
    primary: `
      bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800
      dark:bg-blue-600 dark:hover:bg-blue-500
      focus:ring-blue-500 focus:ring-offset-slate-50
      dark:focus:ring-offset-slate-900
      shadow-sm hover:shadow
    `,
    secondary: `
      bg-slate-200 text-slate-900 hover:bg-slate-300 active:bg-slate-400
      dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600
      focus:ring-blue-500 focus:ring-offset-slate-50
      dark:focus:ring-offset-slate-900
    `,
    danger: `
      bg-red-600 text-white hover:bg-red-700 active:bg-red-800
      dark:bg-red-600 dark:hover:bg-red-500
      focus:ring-red-500 focus:ring-offset-slate-50
      dark:focus:ring-offset-slate-900
      shadow-sm hover:shadow
    `,
    ghost: `
      text-slate-700 hover:bg-slate-100 active:bg-slate-200
      dark:text-slate-300 dark:hover:bg-slate-800 dark:active:bg-slate-700
      focus:ring-blue-500 focus:ring-offset-slate-50
      dark:focus:ring-offset-slate-900
    `,
  };

  return (
    <button
      className={`
        ${baseStyles}
        ${sizeStyles[size]}
        ${variantStyles[variant]}
        ${fullWidth ? "w-full" : ""}
        ${className || ""}
      `}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {icon && !isLoading && icon}
      {children}
    </button>
  );
}
