'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  deriveMasterKey,
  generateSalt,
  importAesKey,
  uint8ToBase64,
} from '@/lib/crypto/deriveKey'
import { encryptData } from '@/lib/crypto/encrypt'
import { useVaultStore } from '@/store/vaultStore'

interface Props {
  userId: string
  onComplete: () => void
}

export default function MasterPasswordSetup({ userId, onComplete }: Props) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const setVaultKey = useVaultStore((s) => s.setVaultKey)
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password.length < 12) {
      setError('মাস্টার পাসওয়ার্ড কমপক্ষে ১২ ক্যারেক্টার হতে হবে')
      return
    }
    if (password !== confirmPassword) {
      setError('পাসওয়ার্ড মিলছে না')
      return
    }

    setLoading(true)
    try {
      // ১. Master password থেকে master key derive (Argon2id)
      const salt = generateSalt()
      const { rawKey: masterKeyRaw } = await deriveMasterKey(password, salt)
      const masterKey = await importAesKey(masterKeyRaw)

      // ২. আসল vault key জেনারেট (এটা দিয়েই সব vault item এনক্রিপ্ট হবে)
      const vaultKeyRaw = crypto.getRandomValues(new Uint8Array(32))
      const vaultKey = await importAesKey(vaultKeyRaw)

      // ৩. vault key কে master key দিয়ে wrap/encrypt করা
      const wrapped = await encryptData(masterKey, {
        vaultKeyRaw: uint8ToBase64(vaultKeyRaw),
      })

      // ৪. Supabase profiles টেবিলে সেভ (শুধু এনক্রিপ্টেড ডেটা যাচ্ছে)
      const { error: dbError } = await supabase
        .from('profiles')
        .update({
          kdf_salt: uint8ToBase64(salt),
          encrypted_vault_key: wrapped.ciphertext,
          vault_key_iv: wrapped.iv,
        })
        .eq('id', userId)

      if (dbError) throw dbError

      // ৫. vault key মেমরিতে রাখা — এখনই vault unlocked হয়ে গেল
      setVaultKey(vaultKey)
      onComplete()
    } catch (err) {
      console.error(err)
      setError('কিছু একটা ভুল হয়েছে, আবার চেষ্টা করুন')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="text-center space-y-1">
          <h1 className="text-xl font-bold">আপনার মাস্টার পাসওয়ার্ড তৈরি করুন</h1>
          <p className="text-sm text-gray-500">
            এই পাসওয়ার্ড কোথাও সেভ থাকে না — ভুলে গেলে ভল্ট রিকভার করা যাবে না।
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            placeholder="মাস্টার পাসওয়ার্ড"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
            required
          />
          <input
            type="password"
            placeholder="পাসওয়ার্ড আবার লিখুন"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
            required
          />

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-black text-white rounded-lg py-2.5 disabled:opacity-50"
          >
            {loading ? 'সেট হচ্ছে...' : 'ভল্ট তৈরি করুন'}
          </button>
        </form>
      </div>
    </div>
  )
}
