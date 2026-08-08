"use client";

import { useTheme } from "./ThemeProvider";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme, isDark } = useTheme();

  const nextTheme = theme === "light" ? "dark" : "light";

  return (
    <button
      onClick={() => setTheme(nextTheme)}
      className={`
        relative inline-flex items-center justify-center
        w-10 h-10 rounded-lg
        transition-colors duration-200
        ${
          isDark
            ? "bg-slate-800 hover:bg-slate-700 text-yellow-400"
            : "bg-slate-200 hover:bg-slate-300 text-slate-600"
        }
        focus:outline-none focus:ring-2 focus:ring-offset-2
        ${isDark ? "focus:ring-blue-500 focus:ring-offset-slate-900" : "focus:ring-blue-500"}
        group
      `}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
    >
      {/* Sun icon */}
      <Sun
        className={`
          absolute w-5 h-5 transition-all duration-300
          ${isDark ? "scale-0 rotate-180 opacity-0" : "scale-100 rotate-0 opacity-100"}
        `}
      />

      {/* Moon icon */}
      <Moon
        className={`
          absolute w-5 h-5 transition-all duration-300
          ${isDark ? "scale-100 rotate-0 opacity-100" : "scale-0 -rotate-180 opacity-0"}
        `}
      />

      {/* Background glow effect on hover */}
      <span
        className={`
          absolute inset-0 rounded-lg opacity-0 group-hover:opacity-10
          transition-opacity duration-200
          ${isDark ? "bg-yellow-400" : "bg-yellow-500"}
        `}
      />
    </button>
  );
}
