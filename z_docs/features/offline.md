# Offline Mode and Sync

Keyra keeps working without internet and syncs later.

**Files:** `src/lib/offline/db.ts`, `src/lib/offline/profileCache.ts`, `src/hooks/useVault.ts`, `src/hooks/useProfile.ts`

## What is cached (IndexedDB)

| Database | Store | Content |
| --- | --- | --- |
| `keyra-offline` | `vaultItems` | Encrypted item rows |
| `keyra-offline` | `folders` | Encrypted folder rows |
| `keyra-offline` | `pendingChanges` | Changes waiting to sync |
| `keyra-offline` | `biometricCredentials` | Biometric unlock record for this device (see [biometric-unlock.md](./biometric-unlock.md)) |
| `keyra_offline_cache` | `profile` | Profile, email, name, avatar |

The `keyra-offline` database is at version 2 (version 2 added `biometricCredentials`). Items and folders are cached **still encrypted**. They are decrypted in memory with the vault key.

The cache is refreshed after every successful online fetch (old rows are cleared and replaced).

## Profile cache

- Saved after each successful profile load.
- Expires after **7 days**. After that it is deleted and a fresh online load is needed.
- Used when the device is offline or the network call fails, so the unlock screen still works.
- Cleared when the user is signed out.
- With no cache and no internet: "You're offline and no saved profile was found on this device."

## What works offline

| Action | Offline? |
| --- | --- |
| Unlock vault (if profile cached), with password or biometrics | Yes |
| View items and folders | Yes |
| Add item | Yes (queued) |
| Edit item | Yes (queued) |
| Delete item | Yes (queued) |
| Favorite, move to folder | Screen only, **not synced** |
| Create, rename folder | No |
| Attachments | No |
| Trash, import, security breach check | No |
| First-time vault setup | No |

## Pending changes queue

Types: `addItem`, `updateItem`, `deleteItem`. Each one stores the **encrypted** payload.

- Offline add also shows the new item at once with a temporary ID.
- When the browser goes back online, `syncPendingChanges()` runs:
  1. For each change, send it to Supabase.
  2. On success, remove it from the queue.
  3. On failure, keep it and log an error (it will retry next time).
  4. Reload items and folders.

## UI

- An amber bar says "You're offline — changes may not sync until you reconnect."
- On the unlock screen: "You're offline — showing your saved profile."

## Lazy database open

The database is opened only when needed and only in the browser, because `indexedDB` does not exist during Next.js build.

## Notes

- An offline-added item gets a temporary ID. After sync the list reloads with the real ID.
- Edit conflicts are not handled. The last change to reach the server wins.
- Anyone with access to the device can see the cached encrypted data, but not read it without the master password.
