"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/vault";

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    setEmail(user.email ?? null);
    setName(user.user_metadata?.full_name || user.user_metadata?.name || null);
    setAvatarUrl(user.user_metadata?.avatar_url ?? null);

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    setProfile(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const needsSetup = profile !== null && profile.kdf_salt === "";

  return {
    profile,
    email,
    name,
    avatarUrl,
    loading,
    needsSetup,
    refetch: load,
  };
}
