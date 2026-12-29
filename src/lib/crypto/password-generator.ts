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

import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import * as zxcvbnCommon from "@zxcvbn-ts/language-common";
import * as zxcvbnEn from "@zxcvbn-ts/language-en";
import { WORDLIST } from "@/lib/crypto/wordlist";

export interface GeneratorOptions {
  mode: "words" | "random";
  length: number;
  prefix?: string;
  wordCount: number;
  separator: "-" | "_" | "." | "";
  includeNumber: boolean;
  includeSymbol: boolean;
  capitalizeWords: boolean;
  leetPrefix: boolean;
}

export const DEFAULT_OPTIONS: GeneratorOptions = {
  mode: "words",
  length: 20,
  prefix: "",
  wordCount: 4,
  separator: "-",
  includeNumber: true,
  includeSymbol: true,
  capitalizeWords: true,
  leetPrefix: false,
};

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*";

// Rejection sampling keeps every value equally likely (no modulo bias).
function secureRandomInt(maxExclusive: number): number {
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const arr = new Uint32Array(1);
  do {
    crypto.getRandomValues(arr);
  } while (arr[0] >= limit);
  return arr[0] % maxExclusive;
}

function pick(source: string): string {
  return source[secureRandomInt(source.length)];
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

function generateRandom(opts: GeneratorOptions): string {
  const sets = [LOWER, UPPER];
  if (opts.includeNumber) sets.push(DIGITS);
  if (opts.includeSymbol) sets.push(SYMBOLS);

  const pool = sets.join("");
  const length = Math.max(12, Math.min(64, opts.length));

  // Retry until every selected character type appears at least once.
  let out = "";
  do {
    out = Array.from({ length }, () => pick(pool)).join("");
  } while (!sets.every((set) => [...out].some((ch) => set.includes(ch))));
  return out;
}

export function generatePassword(opts: GeneratorOptions): string {
  if (opts.mode === "random") return generateRandom(opts);

  let prefix = sanitizePrefix(opts.prefix ?? "");
  if (opts.leetPrefix) prefix = applyLeetspeak(prefix);

  const words = Array.from(
    { length: Math.max(3, Math.min(6, opts.wordCount)) },
    () => {
      const w = WORDLIST[secureRandomInt(WORDLIST.length)];
      return opts.capitalizeWords ? w[0].toUpperCase() + w.slice(1) : w;
    },
  );

  const parts: string[] = [];
  if (prefix) parts.push(prefix);
  parts.push(...words);
  if (opts.includeNumber) {
    const count = 2 + secureRandomInt(2);
    parts.push(Array.from({ length: count }, () => pick(DIGITS)).join(""));
  }
  if (opts.includeSymbol) parts.push(pick(SYMBOLS));

  return parts.join(opts.separator);
}

const zxcvbn = new ZxcvbnFactory({
  dictionary: {
    ...zxcvbnCommon.dictionary,
    ...zxcvbnEn.dictionary,
  },
  graphs: zxcvbnCommon.adjacencyGraphs,
  translations: zxcvbnEn.translations,
});

const LABELS = { 1: "Weak", 2: "Fair", 3: "Strong", 4: "Very strong" } as const;

// Words used by the previous generator. zxcvbn cannot know this small list,
// so it overrates passwords that were built from it.
const LEGACY_WORDS = new Set(
  "falcon quartz ember willow harbor cobalt meadow cipher granite lunar solstice amber raven tundra onyx cascade orbit thistle brisk delta nimbus quokka prism vertex hollow canyon spruce ridge marble flint juniper sable copper azure basalt cedar opal storm ivory maple coral shadow summit velvet zephyr glacier pixel rowan silver topaz violet wren yonder zenith arbor birch crimson dune ferrous gale".split(
    " ",
  ),
);

function isLegacyGenerated(password: string): boolean {
  const words = password.match(/[A-Z]?[a-z]+/g) ?? [];
  const legacy = words.filter((w) => LEGACY_WORDS.has(w.toLowerCase()));
  return legacy.length >= 2 && words.length <= 3;
}

export function estimateStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
} {
  const raw = password ? zxcvbn.check(password.slice(0, 100)).score : 0;
  const score = (isLegacyGenerated(password) ? 1 : Math.max(1, raw)) as
    | 1
    | 2
    | 3
    | 4;
  return { score, label: LABELS[score] };
}
