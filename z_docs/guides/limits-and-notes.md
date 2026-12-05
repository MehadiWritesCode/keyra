# Known Limits, Bugs and Ideas

## Limits

- **No password recovery.** Forget the master password and the vault is lost. This is by design.
- **Google only.** No email and password sign-in.
- **Attachments:** 10 MB each, need internet, loaded fully into memory.
- **Folders:** cannot be created or renamed offline.
- **Offline:** favorite and move-to-folder are not synced. Edit conflicts are not handled.
- **Search:** only site name and username.
- **Unlock lockout** is stored in the browser, so it is not a strong protection on its own.
- **Biometric unlock** needs a device with a platform authenticator and WebAuthn PRF support. It is set up per device and is not synced. It does not work if the site host name changes.
- **Export is plain text** and skips custom fields and attachments.
- **Import** has no duplicate check and puts all items in no folder.
- **Delete account** does not remove the Supabase Auth user.
- **Strength meter and generator:** simple estimate and a small word list (about 60 words, a few repeated).
- **Auto-lock time** (5 min) and Argon2id settings are fixed in code.

## Unused code (safe to remove)

| Item | Note |
| --- | --- |
| `searchValue`, `onSearchChange` props | Accepted by `DashboardLayout` but never used. |
| `kdf_iterations` column | Not read by code. |
| `item_type`, folders `deleted_at` | Columns exist but are not used for anything. |

The old `useAuth.ts`, `ThemeToogle.tsx`, `Card.tsx` and `SessionReasonBanner.tsx` files have already been removed.

## Bugs and rough edges

1. **Header logo link:** `Header.tsx` links to `/vault`, but the real route is `/dashboard/vault`. The link will 404. (It is also a plain `<a>`, so it reloads the page.)
2. **Theme flash script:** the inline script in `layout.tsx` reads the key `theme` (and treats missing as "system"), but `ThemeProvider` saves `keyra-theme` and only knows dark and light. So the "no flash" script does not see the saved choice.
3. **Delete message:** the vault page says "This cannot be undone", but items go to Trash and can be restored.
4. **Orphan files:** deleting an item forever (or emptying trash) removes only the database row. Attachment files stay in storage. Also, files uploaded in the form are not removed if the form is closed without saving.
5. **Duplicate unlock code:** `MasterPasswordUnlock.tsx` repeats the logic of `verifyMasterPassword.ts`.
6. **Copy-pasted hook:** `useIsMobile` is defined again in four files (`AuthLayout`, `FolderBar`, `vault/page`, `settings/page`). It could be one shared hook.
7. **Proxy:** it checks a `/register` route that does not exist.
8. **No session message on login:** the proxy and `AuthRefreshListener` add `?reason=session-expired` or `session-check-failed`, but the login page ignores it.
9. **Old name:** `package.json` name and Supabase `project_id` are still `vaultify`.
10. **Clipboard:** copied passwords stay on the clipboard. There is no auto-clear.
11. **Large base64:** `uint8ToBase64` spreads a whole array into `String.fromCharCode(...)`. This is fine for small keys but not for big data. The file code uses chunks, so files are safe.
12. **Missing SQL:** there is no migration file, so a new Supabase project must be set up by hand from [database.md](../architecture/database.md).
13. **Biometric records stay after logout:** only "Delete account" or the Settings switch removes them from the device.
14. **Raw vault key in memory:** `vaultKeyRaw` is kept in the in-memory store while unlocked (needed to turn on biometrics). It is cleared on lock.

## Ideas for the future

- Add the SQL migration file to the repo.
- Show the session-expired message on the login page.
- Auto-clear the clipboard after 30 seconds.
- Encrypted export option.
- Queue favorite and folder moves for offline sync.
- Server function to fully delete the account.
- Clean up attachment files when deleting items forever.
- Show folders from import files.
- Let the user change the auto-lock time.
- Use `updated_at` for the "old password" check.
