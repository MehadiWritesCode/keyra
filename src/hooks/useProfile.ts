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

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/vault";
import {
  readProfileCache,
  writeProfileCache,
  clearProfileCache,
  type ProfileCache,
} from "@/lib/offline/profileCache";

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const supabase = createClient();

  const applyCache = useCallback((cache: ProfileCache) => {
    setProfile(cache.profile);
    setEmail(cache.email);
    setName(cache.name);
    setAvatarUrl(cache.avatarUrl);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    const offline =
      typeof navigator !== "undefined" && navigator.onLine === false;

    // Offline: skip the network entirely and serve cached profile if we have one.
    if (offline) {
      const cache = await readProfileCache();
      if (cache) {
        applyCache(cache);
        setIsOffline(true);
        setLoading(false);
        return;
      }
      // No (valid, unexpired) cache and no network — nothing we can show.
      setIsOffline(true);
      setError("You're offline and no saved profile was found on this device.");
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.error("getUser failed:", userError.message);
        const cache = await readProfileCache();
        if (cache) {
          // Network call failed (e.g. flaky connection) but we have a
          // previous session cached — fall back instead of hard-failing.
          applyCache(cache);
          setIsOffline(true);
          setLoading(false);
          return;
        }
        setError(userError.message);
        setProfile(null);
        setLoading(false);
        return;
      }

      if (!user) {
        // No authenticated user — not an error, just signed out.
        await clearProfileCache();
        setProfile(null);
        setLoading(false);
        return;
      }

      const nextEmail = user.email ?? null;
      const nextName =
        user.user_metadata?.full_name || user.user_metadata?.name || null;
      const nextAvatarUrl = user.user_metadata?.avatar_url ?? null;

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error("Profile fetch failed:", profileError.message);
        const cache = await readProfileCache();
        if (cache) {
          applyCache(cache);
          setIsOffline(true);
          setLoading(false);
          return;
        }
        setError(profileError.message);
        setProfile(null);
        setLoading(false);
        return;
      }

      setEmail(nextEmail);
      setName(nextName);
      setAvatarUrl(nextAvatarUrl);
      setProfile(data);
      setIsOffline(false);
      setLoading(false);

      if (data) {
        await writeProfileCache({
          profile: data,
          email: nextEmail,
          name: nextName,
          avatarUrl: nextAvatarUrl,
          cachedAt: Date.now(),
        });
      }
    } catch (err) {
      // Network failure, timeout, or unexpected exception — try cache
      // before giving up.
      const message =
        err instanceof Error
          ? err.message
          : "Unexpected error loading profile.";
      console.error("useProfile load() threw:", message);

      const cache = await readProfileCache();
      if (cache) {
        applyCache(cache);
        setIsOffline(true);
        setLoading(false);
        return;
      }

      setError(message);
      setProfile(null);
      setLoading(false);
    }
  }, [applyCache]);

  useEffect(() => {
    load();

    const handleOnline = () => load();
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [load]);

  const needsSetup = profile !== null && profile.kdf_salt === "";

  return {
    profile,
    email,
    name,
    avatarUrl,
    loading,
    error,
    isOffline,
    needsSetup,
    refetch: load,
  };
}
