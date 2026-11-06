# Attachments

Save files (like a scan of an ID) inside a vault item. Files are encrypted.

**Files:** `src/components/vault/VaultItemForm.tsx`, `src/components/vault/AttachmentPreviewModal.tsx`, `src/hooks/useVault.ts`, `src/lib/crypto/encryptFile.ts`

## Rules

| Rule | Value |
| --- | --- |
| Max size per file | 10 MB |
| Allowed types | images, PDF, `.txt`, `.doc`, `.docx` |
| Needs internet | Yes (upload, download, preview) |

A file larger than 10 MB shows: `"name" exceeds the 10MB limit`.

## Upload flow

1. The user picks files or drags them into the form.
2. The browser reads the file, turns it to base64, and encrypts it with the vault key.
3. The encrypted text is uploaded to the Supabase Storage bucket `vault-attachments`.
4. Path: `<user id>/<item id>/<attachment id>.enc`
5. The attachment info (file name, size, type, storage path, IV) is saved **inside the encrypted item**.

A progress bar is shown. A failed upload shows an error and a **retry** button.

## Download and preview

1. Download the encrypted text from storage.
2. Decrypt with the vault key.
3. Make a file blob.

**Preview modal:**

- Shows images and PDFs inline. Other files show a file icon.
- Next and previous buttons, and arrow keys, to move between files.
- Escape to close.
- **Download** button to save the real file.

## Remove

- In the form, removing a saved attachment is applied when you click Save (the file is deleted from storage then).
- Removing a newly uploaded file (before saving) deletes it from storage right away.

## Notes

- Files are stored as base64 text inside JSON, then encrypted. This makes them about one third bigger than the original. The 10 MB limit is checked on the original file.
- Whole files are loaded into memory. Very large files could be slow on small phones.
- If the form is closed without saving, files that were already uploaded stay in storage. See [limits-and-notes.md](../guides/limits-and-notes.md).
- Attachments are **not** included in the JSON export.
