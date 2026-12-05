# Encryption

All encryption happens **in the browser**. The server never sees plain data.

**Folder:** `src/lib/crypto/`

## Key design (two keys)

```
Master password + salt
      |  Argon2id
      v
  Master key  ------ wraps ------>  Vault key (random, 32 bytes)
                                         |
                                         v
                       encrypts items, folder names, attachments
```

- **Master key** comes from your password. It only protects the vault key.
- **Vault key** is random. It encrypts all your data.
- Only the **wrapped** (encrypted) vault key is stored in the database.

Why two keys? Changing the master password only re-wraps the vault key. Your data does not need re-encrypting.

## Files

| File | What it does |
| --- | --- |
| `deriveKey.ts` | Random salt, Argon2id key derivation, base64 helpers, import AES key |
| `encrypt.ts` | Encrypt any data with AES-256-GCM |
| `decrypt.ts` | Decrypt and parse back |
| `encryptFile.ts` | Encrypt and decrypt file attachments |
| `verifyMasterPassword.ts` | Check a password, return the vault key |
| `changeMasterPassword.ts` | Re-wrap the vault key with a new password |
| `biometric.ts` | Optional biometric unlock: wraps the vault key with a WebAuthn PRF key (see [biometric-unlock.md](../features/biometric-unlock.md)) |

## Key derivation

- Algorithm: **Argon2id** (via `hash-wasm`, runs in WebAssembly)
- Settings: 3 iterations, 64 MB memory, 1 thread, 32-byte output
- Salt: 16 random bytes, saved in the profile

These settings are fixed in code. The `kdf_iterations` column exists in the database but is not read.

## Encrypting data

- Algorithm: **AES-256-GCM** with the Web Crypto API.
- Each encryption uses a new random 12-byte IV.
- Data is turned into JSON, then encrypted.
- Output is `{ ciphertext, iv }`, both as base64 text.
- If decryption fails (wrong key or changed data), it throws "Decryption failed — wrong password or corrupted data".

## What is encrypted

| Data | Encrypted? |
| --- | --- |
| Item site, username, password, notes, URL, custom fields, attachment info | Yes (one blob per item) |
| Folder names | Yes |
| Attachment files | Yes |
| Wrapped vault key | Yes (by master key) |
| Biometric copy of the vault key (on one device, in IndexedDB) | Yes (by a key from the device authenticator) |
| Favorite flag, folder link, created time | No (plain columns) |
| Email, name | No (from Google account) |

## Where the key lives

**File:** `src/store/vaultStore.ts`

The vault key is kept only in a Zustand store in memory:

- `vaultKey`: the AES `CryptoKey`, imported as **non-extractable**. Used for every encrypt and decrypt.
- `vaultKeyRaw`: the raw 32 bytes. Kept in memory so the app can re-wrap the key (turning on biometric unlock needs it).
- `setVaultKey(key, raw)` unlocks.
- `lock()` clears both.

Neither is saved to disk or `localStorage` in plain form. A page refresh locks the vault.

The only stored copy of the vault key besides the one in the database is the optional biometric copy, which stays on that device and is encrypted (see [biometric-unlock.md](../features/biometric-unlock.md)).
