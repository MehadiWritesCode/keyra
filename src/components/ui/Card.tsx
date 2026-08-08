import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "elevated" | "outlined" | "flat";
  hoverable?: boolean;
}

export function Card({
  variant = "elevated",
  hoverable = false,
  className,
  children,
  ...props
}: CardProps) {
  const baseStyles = `
    rounded-lg transition-all duration-200
    overflow-hidden
  `;

  const variantStyles = {
    elevated: `
      bg-white dark:bg-slate-800
      shadow-sm dark:shadow-dark
      hover:shadow-md dark:hover:shadow-lg
    `,
    outlined: `
      bg-white dark:bg-slate-800/50
      border border-slate-200 dark:border-slate-700
      hover:border-slate-300 dark:hover:border-slate-600
    `,
    flat: `
      bg-slate-50 dark:bg-slate-800/50
      hover:bg-slate-100 dark:hover:bg-slate-700/50
    `,
  };

  const hoverableStyles = hoverable ? "cursor-pointer" : "";

  return (
    <div
      className={`
        ${baseStyles}
        ${variantStyles[variant]}
        ${hoverableStyles}
        ${className || ""}
      `}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`px-6 py-4 border-b border-slate-200 dark:border-slate-700 ${className || ""}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardBody({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`px-6 py-4 ${className || ""}`} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 ${className || ""}`}
      {...props}
    >
      {children}
    </div>
  );
}
