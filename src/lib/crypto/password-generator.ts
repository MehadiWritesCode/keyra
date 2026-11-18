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

// Small curated wordlist — no offensive/ambiguous words, 4-8 letters,
// capitalized at use-time for readability inside the generated password.
export const WORDLIST = [
  "falcon",
  "quartz",
  "ember",
  "willow",
  "harbor",
  "cobalt",
  "meadow",
  "cipher",
  "granite",
  "lunar",
  "solstice",
  "amber",
  "raven",
  "tundra",
  "onyx",
  "cascade",
  "orbit",
  "thistle",
  "brisk",
  "ember",
  "delta",
  "nimbus",
  "quokka",
  "prism",
  "vertex",
  "hollow",
  "canyon",
  "spruce",
  "ridge",
  "marble",
  "flint",
  "juniper",
  "sable",
  "copper",
  "azure",
  "basalt",
  "cedar",
  "opal",
  "storm",
  "ivory",
  "maple",
  "coral",
  "shadow",
  "summit",
  "velvet",
  "willow",
  "zephyr",
  "ember",
  "glacier",
  "pixel",
  "rowan",
  "silver",
  "topaz",
  "violet",
  "wren",
  "yonder",
  "zenith",
  "arbor",
  "birch",
  "crimson",
  "dune",
  "ferrous",
  "gale",
] as const;

export interface GeneratorOptions {
  prefix?: string;
  wordCount: number; // 1-3
  separator: "-" | "_" | "." | "";
  includeNumber: boolean;
  includeSymbol: boolean;
  capitalizeWords: boolean;
  leetPrefix: boolean;
}

export const DEFAULT_OPTIONS: GeneratorOptions = {
  prefix: "",
  wordCount: 2,
  separator: "-",
  includeNumber: true,
  includeSymbol: true,
  capitalizeWords: true,
  leetPrefix: false,
};

const SYMBOLS = "!@#$%^&*";

function secureRandomInt(maxExclusive: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % maxExclusive;
}

function randomWord(): string {
  return WORDLIST[secureRandomInt(WORDLIST.length)];
}

function randomDigits(count: number): string {
  let out = "";
  for (let i = 0; i < count; i++) out += secureRandomInt(10).toString();
  return out;
}

function randomSymbol(): string {
  return SYMBOLS[secureRandomInt(SYMBOLS.length)];
}

// Only allow alphanumerics, dash, underscore in the prefix — blocks
// injection/weird chars from ending up in a stored vault field.
export function sanitizePrefix(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 16);
}

const LEET_MAP: Record<string, string> = {
  s: "$",
  S: "$",
  a: "@",
  A: "@",
  o: "0",
  O: "0",
  i: "1",
  I: "1",
  e: "3",
  E: "3",
};

export function applyLeetspeak(text: string): string {
  return text
    .split("")
    .map((ch) => LEET_MAP[ch] ?? ch)
    .join("");
}

export function generatePassword(opts: GeneratorOptions): string {
  let prefix = sanitizePrefix(opts.prefix ?? "");
  if (opts.leetPrefix) prefix = applyLeetspeak(prefix);
  const sep = opts.separator;

  const words = Array.from(
    { length: Math.max(1, Math.min(3, opts.wordCount)) },
    () => {
      const w = randomWord();
      return opts.capitalizeWords ? w[0].toUpperCase() + w.slice(1) : w;
    },
  );

  const parts: string[] = [];
  if (prefix) parts.push(prefix);
  parts.push(...words);
  if (opts.includeNumber) parts.push(randomDigits(2 + secureRandomInt(2))); // 2-3 digits
  if (opts.includeSymbol) parts.push(randomSymbol());

  return parts.join(sep);
}

// Lightweight strength heuristic (not a replacement for zxcvbn, but
// dependency-free and good enough for a visual meter).
export function estimateStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
} {
  let entropy = 0;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasDigit) poolSize += 10;
  if (hasSymbol) poolSize += SYMBOLS.length;

  entropy = password.length * Math.log2(Math.max(poolSize, 1));

  if (entropy < 40) return { score: 1, label: "Weak" };
  if (entropy < 60) return { score: 2, label: "Fair" };
  if (entropy < 80) return { score: 3, label: "Strong" };
  return { score: 4, label: "Very strong" };
}
