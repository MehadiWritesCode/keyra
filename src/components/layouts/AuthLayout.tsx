import React from "react";
import { Lock } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-blue-600 dark:bg-blue-600 mb-4 shadow-md">
            <Lock className="w-6 h-6 text-white" />
          </div>

          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Keyra
          </h1>

          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            Zero-knowledge password manager
          </p>

          <h2 className="text-2xl font-semibold text-slate-900 dark:text-white mb-2">
            {title}
          </h2>

          {subtitle && (
            <p className="text-slate-600 dark:text-slate-400">{subtitle}</p>
          )}
        </div>

        {/* Content */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg p-8 space-y-6">
          {children}
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          <p>🔐 Your master password never leaves your browser.</p>
        </div>
      </div>
    </div>
  );
}
