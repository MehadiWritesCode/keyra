"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useVaultStore } from "@/store/vaultStore";

export function useLogout() {
  const router = useRouter();
  const lock = useVaultStore((s) => s.lock);

  return async () => {
    lock();
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error("Sign out failed:", err);
    } finally {
      router.push("/login");
    }
  };
}
