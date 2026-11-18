"use client";

/*
 * Keyra - A personal, zero-knowledge password manager
 * Copyright (C) 2026 Md. Mehadi Hasan
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Licensed under the GNU AGPL-3.0-only, with additional terms under
 * Section 7 of the AGPL-3.0. See LICENSE and NOTICE for details.
 *
 * Original Author: Md. Mehadi Hasan
 */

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
