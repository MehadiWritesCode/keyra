# Trash

Deleted items go here first, so they can be restored.

**File:** `src/app/dashboard/trash/page.tsx`
Logic in: `src/hooks/useVault.ts`

## How to open

Settings, then **Trash** (`/dashboard/trash`).

## Flow

```
Delete item  ->  deleted_at is set (soft delete)  ->  item is in Trash
                                                          |
                      Restore  <-------------------------+------> Delete forever
```

## Actions

| Action | What happens |
| --- | --- |
| Delete (on vault page) | Sets `deleted_at` to now. The item disappears from the vault. |
| Restore | Clears `deleted_at`. The item returns and the vault reloads. |
| Delete forever | Real delete of that row, after a confirm box |
| Empty trash | Real delete of all trashed rows, after a confirm box |

The page shows a loading spinner, an empty state ("Inbox" icon), and a loading state on the Restore button.

## Rules

- Trash needs internet. It does not use the offline cache.
- There is **no auto-delete**. Items stay until you delete them.
- Trashed items are fetched and decrypted when the page opens.
- A page-level setting (`dynamic = "force-dynamic"`) stops Next.js from pre-rendering this page, because it uses IndexedDB (not available at build time).

## Notes

- Deleting forever removes the database row, but **not** the attachment files in storage. See [limits-and-notes.md](../guides/limits-and-notes.md).
- The delete confirm on the vault page says "This cannot be undone", but the item actually goes to Trash and can be restored.
