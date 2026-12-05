# Vault Items

The saved logins. This is the main screen.

**Files:** `src/app/dashboard/vault/page.tsx`, `src/components/vault/VaultItemForm.tsx`, `src/hooks/useVault.ts`

## What an item has

| Field | Required | Note |
| --- | --- | --- |
| Site name | Yes | |
| Username | Yes | |
| Password | Yes | |
| URL | No | Shown as a link |
| Notes | No | |
| Custom fields | No | Label, value, and a "secret" switch |
| Attachments | No | See [attachments.md](./attachments.md) |
| Favorite | No | Star |
| Folder | No | See [folders.md](./folders.md) |

Types are in `src/types/vault.ts`.

## Vault page

- Title "Your Vault" with the item count.
- **Search** by site name or username (a search icon opens a bar on mobile).
- **Add Password** button.
- Folder bar ([folders.md](./folders.md)).
- List of items. On desktop they are cards in a grid. On mobile they are a list; tap a row to expand it.

Each item lets the user:

- Copy username or password (and custom field values).
- Show or hide the password (hidden shows dots, max 14).
- Show or hide secret custom fields.
- Open the URL in a new tab.
- Open attachments in a preview.
- Star or unstar.
- Move to a folder with a dropdown.
- **Edit**.
- **Delete** (goes to [trash](./trash.md)).

Empty states: "No passwords found" with a hint for search, empty folder, or empty vault.

## Add / edit form

**File:** `VaultItemForm.tsx`

- Opens as a bottom sheet on mobile and a dialog on desktop.
- Required fields: site, username, password. Missing = "Site, username, and password are required".
- Custom fields can be added and removed.
- Attachments can be added by choosing files or dragging.
- Save waits for uploads to finish.
- Removed attachments are deleted from storage when you save.

## useVault hook

**File:** `src/hooks/useVault.ts`

The central data hook. It loads, decrypts and changes data.

| Function | What it does |
| --- | --- |
| `items`, `folders` | Decrypted lists |
| `addItem`, `updateItem` | Encrypt and save (queue if offline) |
| `deleteItem` | Move to trash (soft delete) |
| `toggleFavorite` | Star on or off |
| `moveItemToFolder` | Change folder |
| `importItems` | Bulk add ([import-export.md](./import-export.md)) |
| trash functions | See [trash.md](./trash.md) |
| attachment functions | See [attachments.md](./attachments.md) |
| `syncPendingChanges` | Upload offline changes ([offline.md](./offline.md)) |

Loading flow:

1. Needs the vault key (unlocked).
2. If online, fetch rows from Supabase, save a copy to IndexedDB, decrypt.
3. If offline or the fetch fails, decrypt the IndexedDB copy.

Delete and move use **optimistic updates**: the screen changes first, and goes back if the server fails.

## Search and filter

Done in the browser on decrypted data. Search matches site and username only (not URL or notes).
