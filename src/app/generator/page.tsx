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

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, RefreshCw, Check, ArrowLeft } from "lucide-react";
import {
  generatePassword,
  estimateStrength,
  DEFAULT_OPTIONS,
  type GeneratorOptions,
} from "@/lib/crypto/password-generator";

const STRENGTH_COLORS = [
  "bg-slate-200 dark:bg-slate-800",
  "bg-red-500",
  "bg-amber-500",
  "bg-blue-500",
  "bg-emerald-500",
];

export default function GeneratorPage() {
  const [opts, setOpts] = useState<GeneratorOptions>(DEFAULT_OPTIONS);
  const [password, setPassword] = useState("");
  const [copied, setCopied] = useState(false);

  const regenerate = () => setPassword(generatePassword(opts));

  useEffect(() => {
    regenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts]);

  const strength = estimateStrength(password);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">
      <div className="w-full max-w-md mx-auto px-5 py-6 sm:py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <div className="mt-5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Password Generator
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Memorable word passphrases or random characters.
          </p>
        </div>

        {/* Generated password — full width, no card, just a divider */}
        <div className="mt-7 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xl font-mono font-semibold text-slate-900 dark:text-white break-all leading-snug">
              {password}
            </code>
          </div>

          <div className="flex items-center gap-2 mt-4 -mx-1">
            <button
              onClick={regenerate}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 active:bg-slate-50 dark:active:bg-slate-800 rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Regenerate
            </button>
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700" />
            <button
              onClick={handleCopy}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 active:bg-slate-50 dark:active:bg-slate-800 rounded-lg transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy
                </>
              )}
            </button>
          </div>

          {/* Strength meter */}
          <div className="space-y-1.5 mt-5">
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full ${
                    i <= strength.score
                      ? STRENGTH_COLORS[strength.score]
                      : STRENGTH_COLORS[0]
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {strength.label}
            </p>
          </div>
        </div>

        {/* Options — full width rows, no card wrapper */}
        <div className="mt-2">
          <div className="flex gap-2 py-3">
            {(["words", "random"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setOpts((o) => ({ ...o, mode }))}
                aria-pressed={opts.mode === mode}
                className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
                  opts.mode === mode
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {mode === "words" ? "Words" : "Random"}
              </button>
            ))}
          </div>

          {opts.mode === "random" && (
            <label className="block py-4 border-b border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
              Length: {opts.length}
              <input
                type="range"
                min={12}
                max={64}
                value={opts.length}
                onChange={(e) =>
                  setOpts((o) => ({ ...o, length: Number(e.target.value) }))
                }
                className="w-full mt-2 accent-blue-600"
              />
            </label>
          )}

          {opts.mode === "words" && (
            <>
              <div className="py-4 border-b border-slate-100 dark:border-slate-800">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Prefix (optional)
                </label>
                <input
                  type="text"
                  value={opts.prefix}
                  onChange={(e) =>
                    setOpts((o) => ({ ...o, prefix: e.target.value }))
                  }
                  placeholder="e.g. Nix"
                  maxLength={16}
                  className="w-full mt-2 py-1 bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 text-base text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-between py-4 border-b border-slate-100 dark:border-slate-800">
                <label className="text-sm text-slate-700 dark:text-slate-300">
                  Words
                </label>
                <select
                  value={opts.wordCount}
                  onChange={(e) =>
                    setOpts((o) => ({
                      ...o,
                      wordCount: Number(e.target.value),
                    }))
                  }
                  className="bg-transparent text-sm text-slate-900 dark:text-white text-right focus:outline-none"
                >
                  <option value={3}>3</option>
                  <option value={4}>4</option>
                  <option value={5}>5</option>
                  <option value={6}>6</option>
                </select>
              </div>

              <div className="flex items-center justify-between py-4 border-b border-slate-100 dark:border-slate-800">
                <label className="text-sm text-slate-700 dark:text-slate-300">
                  Separator
                </label>
                <select
                  value={opts.separator}
                  onChange={(e) =>
                    setOpts((o) => ({
                      ...o,
                      separator: e.target
                        .value as GeneratorOptions["separator"],
                    }))
                  }
                  className="bg-transparent text-sm text-slate-900 dark:text-white text-right focus:outline-none"
                >
                  <option value="-">Dash (-)</option>
                  <option value="_">Underscore (_)</option>
                  <option value=".">Dot (.)</option>
                  <option value="">None</option>
                </select>
              </div>
            </>
          )}

          <label className="flex items-center justify-between py-4 border-b border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
            Include numbers
            <input
              type="checkbox"
              checked={opts.includeNumber}
              onChange={(e) =>
                setOpts((o) => ({ ...o, includeNumber: e.target.checked }))
              }
              className="w-4 h-4 accent-blue-600"
            />
          </label>

          <label className="flex items-center justify-between py-4 border-b border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
            Include symbol
            <input
              type="checkbox"
              checked={opts.includeSymbol}
              onChange={(e) =>
                setOpts((o) => ({ ...o, includeSymbol: e.target.checked }))
              }
              className="w-4 h-4 accent-blue-600"
            />
          </label>

          {opts.mode === "words" && (
            <>
              <label className="flex items-center justify-between py-4 border-b border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
                Capitalize words
                <input
                  type="checkbox"
                  checked={opts.capitalizeWords}
                  onChange={(e) =>
                    setOpts((o) => ({
                      ...o,
                      capitalizeWords: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-blue-600"
                />
              </label>

              <label className="flex items-center justify-between py-4 text-sm text-slate-700 dark:text-slate-300">
                <span>
                  Leetspeak prefix
                  <span className="block text-xs text-slate-400 dark:text-slate-500">
                    s→$, a→@, o→0, i→1, e→3
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={opts.leetPrefix}
                  onChange={(e) =>
                    setOpts((o) => ({ ...o, leetPrefix: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-600"
                />
              </label>
            </>
          )}
        </div>

        <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed mt-6">
          Generated entirely in your browser — nothing is sent to any server.
        </p>
      </div>
    </div>
  );
}
