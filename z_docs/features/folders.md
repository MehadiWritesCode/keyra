# Folders

Group items into folders.

**Files:** `src/components/vault/FolderBar.tsx`, `src/app/dashboard/vault/page.tsx`, `src/hooks/useVault.ts`

## Folder bar

Shows filters at the top of the vault:

- **All** (total count)
- **Uncategorized** (items with no folder)
- Each folder with its item count
- A **New folder** button

Click a filter to show only those items. On mobile the bar can use a dropdown.

## Actions

| Action | How |
| --- | --- |
| Create | New folder button, type a name |
| Rename | Edit a folder, change the name |
| Delete | Edit a folder, then delete. Confirm: "Items inside will become uncategorized" |
| Move an item | Dropdown on the item, or drag and drop |

## Folder names are encrypted

The name is encrypted with the vault key before saving (`encrypted_name` and `iv` columns). The server cannot read folder names.

## Drag and drop

**Desktop:** drag the grip icon on an item and drop it on a folder in the bar.

**Mobile:** press and hold an item header for about 350 ms (the phone vibrates a little). A tray of folders appears at the bottom. Drag to a folder and release. Dropping on **Unfiled** removes the folder. The tray auto-scrolls when you drag near the left or right edge.

A short tap (without holding) expands or collapses the item.

## Deleting a folder

1. Items in the folder are set to no folder.
2. The folder row is deleted for good (it is not soft-deleted).

## Offline

Folders can be read offline from the cache, but **creating and renaming need internet**. The app shows "Folders can't be created offline yet".

## Notes

- The `folders` table has a `deleted_at` column and the app only loads rows where it is empty, but nothing sets it. Folders are removed with a real delete.
- Moving an item to a folder while offline changes only the screen. It is not queued for sync. See [offline.md](./offline.md).
