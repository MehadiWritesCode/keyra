# Master Password

The master password unlocks your vault. It is **never sent to the server** and **never stored**. If you forget it, the vault cannot be recovered.

**Files:** `src/components/auth/VaultGate.tsx`, `MasterPasswordSetup.tsx`, `MasterPasswordUnlock.tsx`

## The gate

`VaultGate` wraps every `/dashboard/*` page (`src/app/dashboard/layout.tsx`). It decides what to show:

| State | What the user sees |
| --- | --- |
| Loading | Spinner |
| No profile | Error message and Retry |
| First time (`needsSetup`) and online | **Create master password** screen |
| First time but offline | "Vault setup needs an internet connection" |
| Profile ready, vault locked | **Unlock** screen |
| Unlocked | The page |

When offline, an amber bar shows at the top.

## Setup (first time)

**File:** `MasterPasswordSetup.tsx`

Rules:

- At least **12 characters**.
- Both fields must match.

Steps:

1. Make a random salt.
2. Argon2id turns the password and salt into a **master key**.
3. Make a random 32-byte **vault key**.
4. Encrypt the vault key with the master key ("wrapping").
5. Save salt, wrapped vault key and IV to the `profiles` row.
6. Keep the vault key in memory and unlock.

See [encryption.md](../architecture/encryption.md).

## Unlock

**File:** `MasterPasswordUnlock.tsx`

1. Reads the salt from the profile.
2. Argon2id makes the master key.
3. Tries to decrypt the vault key.
4. If it works, the key (and its raw bytes) go into memory and the vault opens.
5. If it fails, the password is wrong.

If biometric unlock is set up on this device, the screen also shows **Unlock with biometrics**. See [biometric-unlock.md](./biometric-unlock.md).

There is no "check password" call to the server. A wrong password simply fails to decrypt.

The unlock screen also has a **Log out** option with a confirm box.

## Wrong attempts and lockout

**File:** `src/lib/security/unlockAttempts.ts`

| Attempt | Result |
| --- | --- |
| 1 to 5 wrong | "Incorrect master password" |
| 6th wrong | Locked for 30 seconds |
| Each next wrong | Lock time doubles (60s, 120s...) up to 5 minutes |
| Correct password | Counter resets |

- The count is saved in `localStorage` per profile, so a page refresh does not reset it.
- The button shows a countdown like "Try again in 30s" (or "1m 0s").
- A failed biometric prompt does not count. A successful biometric unlock resets the counter. The biometric button is disabled during a lockout.

> This lockout is only in the browser. It slows normal users, but someone who clears browser storage can reset it.

## Change master password

**Files:** `src/lib/crypto/changeMasterPassword.ts`, modal in `src/app/dashboard/settings/page.tsx`

1. Enter current password, new password (12+ characters), and confirm.
2. The app checks the current password.
3. It makes a new salt and a new master key.
4. It wraps the **same vault key** again with the new master key.
5. It updates the profile row.

Because the vault key does not change, **items are not re-encrypted**. This is fast even for big vaults. The vault stays unlocked. A biometric setup on a device keeps working, because it wraps the same vault key.

## Verify helper

`src/lib/crypto/verifyMasterPassword.ts` checks a password and returns the vault key and its raw bytes. It is used by change password, clear vault, and delete account. `MasterPasswordUnlock.tsx` repeats the same steps instead of calling it.
