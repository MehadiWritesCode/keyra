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

import type { VaultItemInput } from "@/hooks/useVault";

export interface ParseResult {
  items: VaultItemInput[];
  skipped: number;
  format: "keyra" | "bitwarden-json" | "csv";
}

// ---------------------------------------------------------------------------
// Minimal RFC4180-ish CSV parser — handles quoted fields, escaped ""
// quotes, and commas/newlines inside quotes. Good enough for the password
// manager exports this is meant to read (Chrome, LastPass, Bitwarden), none
// of which do anything more exotic than that.
// ---------------------------------------------------------------------------
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      pushField();
    } else if (char === "\n") {
      pushRow();
    } else if (char === "\r") {
      // no-op — a following \n (if any) ends the row
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) pushRow();

  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

const SITE_ALIASES = ["name", "title", "site", "sitename"];
const URL_ALIASES = ["url", "login_uri", "uri", "website", "web site"];
const USERNAME_ALIASES = ["username", "login_username", "user", "login"];
const PASSWORD_ALIASES = ["password", "login_password", "pass"];
const NOTES_ALIASES = ["notes", "note", "extra", "comments"];

function findColumn(header: string[], aliases: string[]): number {
  const normalized = header.map((h) => h.trim().toLowerCase());
  for (const alias of aliases) {
    const idx = normalized.indexOf(alias);
    if (idx !== -1) return idx;
  }
  return -1;
}

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function parseCsvExport(text: string): ParseResult {
  const rows = parseCsv(text.trim());
  if (rows.length < 2) return { items: [], skipped: 0, format: "csv" };

  const header = rows[0];
  const siteCol = findColumn(header, SITE_ALIASES);
  const urlCol = findColumn(header, URL_ALIASES);
  const userCol = findColumn(header, USERNAME_ALIASES);
  const passCol = findColumn(header, PASSWORD_ALIASES);
  const notesCol = findColumn(header, NOTES_ALIASES);

  const items: VaultItemInput[] = [];
  let skipped = 0;

  for (const cols of rows.slice(1)) {
    const password = passCol !== -1 ? (cols[passCol] ?? "").trim() : "";
    const username = userCol !== -1 ? (cols[userCol] ?? "").trim() : "";
    const url = urlCol !== -1 ? (cols[urlCol] ?? "").trim() : "";
    const site =
      (siteCol !== -1 ? (cols[siteCol] ?? "").trim() : "") ||
      (url ? safeHostname(url) : "") ||
      "Imported item";
    const notes = notesCol !== -1 ? (cols[notesCol] ?? "").trim() : "";

    if (!password && !username && !url) {
      skipped++;
      continue;
    }

    items.push({
      site,
      username,
      password,
      notes: notes || undefined,
      url: url || undefined,
    });
  }

  return { items, skipped, format: "csv" };
}

interface KeyraExportItem {
  site?: string;
  username?: string;
  password?: string;
  notes?: string;
  url?: string;
}

interface KeyraExportPayload {
  version?: number;
  items?: KeyraExportItem[];
}

interface BitwardenLoginUri {
  uri?: string;
}

interface BitwardenExportItem {
  type?: number; // 1 = login
  name?: string;
  notes?: string | null;
  login?: {
    username?: string | null;
    password?: string | null;
    uris?: BitwardenLoginUri[];
  };
}

interface BitwardenExportPayload {
  items?: BitwardenExportItem[];
}

function parseJsonExport(text: string): ParseResult {
  const data = JSON.parse(text) as KeyraExportPayload & BitwardenExportPayload;

  const isKeyraFormat =
    Array.isArray(data.items) &&
    data.items.every(
      (i) => i && typeof i === "object" && "site" in i && "password" in i,
    );

  if (isKeyraFormat) {
    const items: VaultItemInput[] = (data.items ?? []).map((i) => ({
      site: i.site || "Imported item",
      username: i.username || "",
      password: i.password || "",
      notes: i.notes || undefined,
      url: i.url || undefined,
    }));
    return { items, skipped: 0, format: "keyra" };
  }

  if (Array.isArray(data.items)) {
    const items: VaultItemInput[] = [];
    let skipped = 0;

    for (const raw of data.items) {
      // Bitwarden's schema: type 1 = login. Skip cards/identities/notes.
      if (raw.type !== 1 || !raw.login) {
        skipped++;
        continue;
      }
      items.push({
        site: raw.name || "Imported item",
        username: raw.login.username || "",
        password: raw.login.password || "",
        notes: raw.notes || undefined,
        url: raw.login.uris?.[0]?.uri || undefined,
      });
    }

    return { items, skipped, format: "bitwarden-json" };
  }

  throw new Error("Unrecognized JSON export format.");
}

/**
 * Parses a password-manager export file — Keyra's own JSON export,
 * Bitwarden's JSON export, or a CSV export from Chrome, LastPass,
 * Bitwarden, or similar — into a flat list of vault items ready to
 * import. Runs entirely client-side; the file never leaves the browser
 * during parsing.
 */
export function parsePasswordExport(
  fileName: string,
  rawContent: string,
): ParseResult {
  // Strip a UTF-8 BOM some exporters (Chrome, Excel) prepend to CSV/JSON.
  const content = rawContent.replace(/^\uFEFF/, "");
  const trimmed = content.trim();
  const looksLikeJson = trimmed.startsWith("{") || trimmed.startsWith("[");

  if (looksLikeJson || fileName.toLowerCase().endsWith(".json")) {
    return parseJsonExport(trimmed);
  }

  return parseCsvExport(content);
}
