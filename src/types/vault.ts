export interface Profile {
  id: string
  email: string
  kdf_salt: string
  kdf_iterations: number
  encrypted_vault_key: string
  vault_key_iv: string
  created_at: string
}

// vault_key এনক্রিপ্ট করার সময় এই শেপে JSON বানিয়ে encryptData()-এ পাঠানো হয়
export interface VaultKeyPayload {
  vaultKeyRaw: string // base64 — random generated AES key, master key দিয়ে wrap করা
}

export interface DecryptedVaultItem {
  id: string
  site: string
  username: string
  password: string
  notes?: string
  url?: string
}

export interface VaultItemRow {
  id: string
  user_id: string
  encrypted_data: string
  iv: string
  item_type: string
  favorite: boolean
  folder_id: string | null
  created_at: string
  updated_at: string
}
