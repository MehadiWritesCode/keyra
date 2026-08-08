'use client'

import { useState } from 'react'
import { deriveMasterKey, importAesKey, base64ToUint8 } from '@/lib/crypto/deriveKey'
import { decryptData } from '@/lib/crypto/decrypt'
import { useVaultStore } from '@/store/vaultStore'
import type { Profile, VaultKeyPayload } from '@/types/vault'

interface Props {
  profile: Profile
  onComplete: () => void
}

export default function MasterPasswordUnlock({ profile, onComplete }: Props) {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const setVaultKey = useVaultStore((s) => s.setVaultKey)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // ১. DB থেকে আনা salt দিয়ে master key পুনরায় derive
      const salt = base64ToUint8(profile.kdf_salt)
      const { rawKey: masterKeyRaw } = await deriveMasterKey(password, salt)
      const masterKey = await importAesKey(masterKeyRaw)

      // ২. এনক্রিপ্টেড vault key ডিক্রিপ্ট করার চেষ্টা
      //    ভুল পাসওয়ার্ড হলে AES-GCM decrypt এখানেই fail করবে (built-in auth check)
      const payload = await decryptData<VaultKeyPayload>(masterKey, {
        ciphertext: profile.encrypted_vault_key,
        iv: profile.vault_key_iv,
      })

      const vaultKeyRaw = base64ToUint8(payload.vaultKeyRaw)
      const vaultKey = await importAesKey(vaultKeyRaw)

      setVaultKey(vaultKey)
      onComplete()
    } catch (err) {
      setError('ভুল মাস্টার পাসওয়ার্ড, আবার চেষ্টা করুন')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="text-center space-y-1">
          <h1 className="text-xl font-bold">ভল্ট আনলক করুন</h1>
          <p className="text-sm text-gray-500">
            {profile.email} — আপনার মাস্টার পাসওয়ার্ড দিন
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            placeholder="মাস্টার পাসওয়ার্ড"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
            autoFocus
            required
          />

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white rounded-lg py-2.5 disabled:opacity-50"
          >
            {loading ? 'আনলক হচ্ছে...' : 'আনলক করুন'}
          </button>
        </form>
      </div>
    </div>
  )
}
