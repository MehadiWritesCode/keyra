# Known Limits, Unused Code and Bugs

## Limits

- **No password recovery.** Forget the master password and the vault is lost. This is by design.
- **Google only.** No email and password sign-in.
- **Attachments:** 10 MB each, need internet, loaded fully into memory.
- **Folders:** cannot be created or renamed offline.
- **Offline:** favorite and move-to-folder are not synced. Edit conflicts are not handled.
- **Search:** only site name and username.
- **Unlock lockout** is stored in the browser, so it is not a strong protection on its own.
- **Export is plain text** and skips custom fields and attachments.
- **Import** has no duplicate check and puts all items in no folder.
- **Delete account** does not remove the Supabase Auth user.
- **Strength meter and generator:** simple estimate and a small word list (about 60 words).
- **Auto-lock time** (5 min) and Argon2id settings are fixed in code.

## Unused code (safe to remove)

| File | Note |
| --- | --- |
| `src/hooks/useAuth.ts` | Old copy of `useProfile`. `VaultGate` and settings use `hooks/useProfile.ts`. |
| `src/components/theme/ThemeToogle.tsx` | A second theme provider (with "system" mode). Not imported. Also the file name is misspelled. |
| `src/components/ui/Card.tsx` | Not imported anywhere. |
| `src/components/auth/SessionReasonBanner.tsx` | Not used. The login page does not show the session-expired message yet. |
| `searchValue`, `onSearchChange` props | Accepted by `DashboardLayout` but never used. |
| `kdf_iterations` column | Not read by code. |
| `item_type`, folders `deleted_at` | Columns exist but are not used. |

## Bugs and rough edges

1. **Header logo link:** `Header.tsx` links to `/vault`, but the real route is `/dashboard/vault`. The link will 404.
2. **Theme flash script:** the inline script in `layout.tsx` reads the key `theme`, but `ThemeProvider` saves `keyra-theme`. So the "no flash" script does not see the saved choice.
3. **Delete message:** the vault page says "This cannot be undone", but items go to Trash and can be restored.
4. **Orphan files:** deleting an item forever (or emptying trash) removes only the database row. Attachment files stay in storage. Also, files uploaded in the form are not removed if the form is closed without saving.
5. **Duplicate unlock code:** `MasterPasswordUnlock.tsx` repeats the logic of `verifyMasterPassword.ts`.
6. **Copy-pasted hook:** `useIsMobile` is defined again in several files. It could be one shared hook.
7. **Proxy:** it checks a `/register` route that does not exist.
8. **README is out of date:** it lists a `login/` folder and `trash/` folder at the wrong paths, says import is "in progress", and mentions a migration file that is missing.
9. **Old name:** `package.json` name and Supabase `project_id` are still `vaultify`.
10. **Clipboard:** copied passwords stay on the clipboard. There is no auto-clear.
11. **Large base64:** `uint8ToBase64` spreads a whole array into `String.fromCharCode(...)`. This is fine for small keys but not for big data. The file code uses chunks, so files are safe.

## Ideas for the future

- Add the SQL migration file to the repo.
- Auto-clear the clipboard after 30 seconds.
- Encrypted export option.
- Queue favorite and folder moves for offline sync.
- Server function to fully delete the account.
- Show folders from import files.
- Let the user change the auto-lock time.
- Use `updated_at` for the "old password" check.
