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

import { estimateStrength } from "@/lib/crypto/password-generator";
import type { VaultItem } from "@/hooks/useVault";

// Item-er boyosh (created_at theke) eto dinerr beshi hole "old" hishebe flag hobe.
// useVault kono updated_at expose kore na, tai createdAt-i best available signal.
const STALE_DAYS = 180;

export interface AuditItem {
  id: string;
  site: string;
  username: string;
  url?: string;
  strengthScore: 0 | 1 | 2 | 3 | 4;
  strengthLabel: string;
  weak: boolean;
  reused: boolean;
  reusedCount: number;
  old: boolean;
  ageDays: number;
  insecureUrl: boolean;
  duplicateSite: boolean;
  hasIssue: boolean;
  // Breach status filled in later (async, opt-in) — starts unknown.
  breachChecked: boolean;
  breached: boolean;
  breachCount: number;
}

export interface AuditSummary {
  total: number;
  weak: number;
  reused: number;
  old: number;
  insecureUrl: number;
  duplicateSite: number;
  breached: number;
  breachCheckedCount: number;
  score: number; // 0-100, higher = healthier vault
}

function normalizeSite(site: string): string {
  return site.trim().toLowerCase();
}

/**
 * Runs every fully client-side, no-network check over decrypted vault items.
 * Nothing here ever leaves the browser.
 */
export function auditVaultItems(items: VaultItem[]): AuditItem[] {
  const passwordCounts = new Map<string, number>();
  for (const it of items) {
    if (!it.password) continue;
    passwordCounts.set(it.password, (passwordCounts.get(it.password) ?? 0) + 1);
  }

  const siteCounts = new Map<string, number>();
  for (const it of items) {
    const key = normalizeSite(it.site);
    if (!key) continue;
    siteCounts.set(key, (siteCounts.get(key) ?? 0) + 1);
  }

  const now = Date.now();

  return items.map((it) => {
    const strength = estimateStrength(it.password || "");
    const reusedCount = it.password
      ? (passwordCounts.get(it.password) ?? 1)
      : 1;
    const ageDays = it.createdAt
      ? Math.floor((now - new Date(it.createdAt).getTime()) / 86_400_000)
      : 0;
    const insecureUrl = !!it.url && /^http:\/\//i.test(it.url.trim());
    const siteKey = normalizeSite(it.site);
    const duplicateSite = !!siteKey && (siteCounts.get(siteKey) ?? 0) > 1;
    const weak = strength.score <= 1;
    const old = ageDays >= STALE_DAYS;
    const reused = reusedCount > 1;

    return {
      id: it.id,
      site: it.site,
      username: it.username,
      url: it.url,
      strengthScore: strength.score,
      strengthLabel: strength.label,
      weak,
      reused,
      reusedCount,
      old,
      ageDays,
      insecureUrl,
      duplicateSite,
      hasIssue: weak || reused || old || insecureUrl || duplicateSite,
      breachChecked: false,
      breached: false,
      breachCount: 0,
    } satisfies AuditItem;
  });
}

export function summarizeAudit(items: AuditItem[]): AuditSummary {
  const total = items.length;
  const weak = items.filter((i) => i.weak).length;
  const reused = items.filter((i) => i.reused).length;
  const old = items.filter((i) => i.old).length;
  const insecureUrl = items.filter((i) => i.insecureUrl).length;
  const duplicateSite = items.filter((i) => i.duplicateSite).length;
  const breached = items.filter((i) => i.breached).length;
  const breachCheckedCount = items.filter((i) => i.breachChecked).length;

  let score = 100;
  if (total > 0) {
    const flagged = items.filter(
      (i) =>
        i.weak ||
        i.reused ||
        i.old ||
        i.insecureUrl ||
        i.duplicateSite ||
        i.breached,
    ).length;
    score = Math.round(100 - (flagged / total) * 100);
  }

  return {
    total,
    weak,
    reused,
    old,
    insecureUrl,
    duplicateSite,
    breached,
    breachCheckedCount,
    score,
  };
}

async function sha1Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-1", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/**
 * Checks a single password against the Have I Been Pwned "Pwned Passwords"
 * range API using k-anonymity: only the first 5 hex chars of the SHA-1 hash
 * ever leave the browser, never the password or the full hash. Returns how
 * many times the password has appeared in known breaches (0 = not found).
 */
export async function checkPasswordBreachCount(
  password: string,
): Promise<number> {
  if (!password) return 0;
  const hashHex = await sha1Hex(password);
  const prefix = hashHex.slice(0, 5);
  const suffix = hashHex.slice(5);

  const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
  if (!res.ok) throw new Error(`breach lookup failed: ${res.status}`);

  const text = await res.text();
  for (const line of text.split("\n")) {
    const [suf, count] = line.trim().split(":");
    if (suf === suffix) return parseInt(count, 10) || 0;
  }
  return 0;
}

/**
 * Runs the breach check for a set of audit items, but only ever hits the
 * network once per *distinct* password (reused passwords share a result).
 * Returns a map of password -> breach count.
 */
export async function checkBreachesForItems(
  items: AuditItem[],
  passwordsById: Map<string, string>,
  onProgress?: (done: number, total: number) => void,
): Promise<Map<string, number>> {
  const uniquePasswords = Array.from(
    new Set(
      items.map((i) => passwordsById.get(i.id)).filter((p): p is string => !!p),
    ),
  );

  const result = new Map<string, number>();
  let done = 0;

  // Sequential, deliberately gentle on the third-party API — this list is
  // usually small (unique passwords in one person's vault).
  for (const pwd of uniquePasswords) {
    try {
      const count = await checkPasswordBreachCount(pwd);
      result.set(pwd, count);
    } catch {
      // leave unset on failure; caller treats missing entries as "unknown"
    } finally {
      done += 1;
      onProgress?.(done, uniquePasswords.length);
    }
  }

  return result;
}
