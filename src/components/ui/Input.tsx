import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
}

export function Input({
  label,
  error,
  helperText,
  icon,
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
          className={`
            block text-sm font-medium mb-2
            ${error ? "text-red-600 dark:text-red-400" : "text-slate-700 dark:text-slate-300"}
            transition-colors duration-200
          `}
        >
          {label}
        </label>
      )}

      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </div>
        )}

        <input
          id={inputId}
          type={type}
          className={`
            w-full px-4 py-2.5 rounded-lg
            bg-white dark:bg-slate-900
            border-2 border-slate-200 dark:border-slate-700
            text-slate-900 dark:text-white
            placeholder-slate-500 dark:placeholder-slate-400

            transition-all duration-200
            focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20
            dark:focus:border-blue-500 dark:focus:ring-blue-500/30

            disabled:opacity-50 disabled:cursor-not-allowed
            disabled:bg-slate-50 dark:disabled:bg-slate-800

            ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500 dark:focus:ring-red-500/30" : ""}

            ${icon ? "pl-10" : ""}

            ${className || ""}
          `}
          {...props}
        />
      </div>

      {error && (
        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {helperText && !error && (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {helperText}
        </p>
      )}
    </div>
  );
}

// Textarea variant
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
          className={`
            block text-sm font-medium mb-2
            ${error ? "text-red-600 dark:text-red-400" : "text-slate-700 dark:text-slate-300"}
          `}
        >
          {label}
        </label>
      )}

      <textarea
        id={textareaId}
        className={`
          w-full px-4 py-2.5 rounded-lg
          bg-white dark:bg-slate-900
          border-2 border-slate-200 dark:border-slate-700
          text-slate-900 dark:text-white
          placeholder-slate-500 dark:placeholder-slate-400

          transition-all duration-200
          focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20
          dark:focus:border-blue-500 dark:focus:ring-blue-500/30

          disabled:opacity-50 disabled:cursor-not-allowed

          resize-vertical min-h-32

          ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : ""}

          ${className || ""}
        `}
        {...props}
      />

      {error && (
        <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {helperText && !error && (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {helperText}
        </p>
      )}
    </div>
  );
}
