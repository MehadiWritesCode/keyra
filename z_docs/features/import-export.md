# Import and Export

Both are in **Settings**, under Vault.

**Files:** `src/app/dashboard/settings/page.tsx`, `src/lib/import/parsePasswordExport.ts`, `src/hooks/useVault.ts`

## Export

- Button: **Export vault**.
- Creates a JSON file in the browser: `keyra-vault-export-YYYY-MM-DD.json`.
- No server call.

Contents:

```json
{
  "exportedAt": "...",
  "version": 1,
  "folders": [{ "id", "name", "createdAt" }],
  "items": [{ "id", "site", "username", "password", "notes", "url", "folderId", "favorite", "createdAt" }]
}
```

> **Warning:** the export file is **not encrypted**. Passwords are in plain text. Keep it safe and delete it after use.

Not included: custom fields and attachments.

## Import

- Button: **Import passwords**. Accepts `.csv` and `.json`.
- Everything is parsed in the browser.

### Supported formats

| Source | File | Notes |
| --- | --- | --- |
| Keyra export | JSON | Items with `site` and `password` |
| Bitwarden | JSON | Only type 1 (login) items. Cards, identities and notes are skipped |
| Chrome, LastPass, Bitwarden, others | CSV | Columns are found by name |

CSV column names it understands:

| Field | Accepted headers |
| --- | --- |
| Site | `name`, `title`, `site`, `sitename` |
| URL | `url`, `login_uri`, `uri`, `website`, `web site` |
| Username | `username`, `login_username`, `user`, `login` |
| Password | `password`, `login_password`, `pass` |
| Notes | `notes`, `note`, `extra`, `comments` |

Details:

- A simple CSV parser handles quotes, commas and line breaks inside quotes.
- A leading BOM character is removed.
- If there is no site name, the URL host is used, else "Imported item".
- Rows with no password, username and URL are skipped.
- The app tells you how many were imported and how many were skipped.

### How it saves

`importItems()` encrypts every item and inserts them all in **one request** (not one by one). All imported items have no folder. It needs internet.

## Notes

- Import adds items. It does not check for duplicates.
- Folders in a Keyra export are not re-created on import.
- The README says import is "in progress", but the code already supports it.
