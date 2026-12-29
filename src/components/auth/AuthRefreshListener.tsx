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

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Mobile PWAs suspend JS timers when backgrounded, so Supabase's
 * built-in auto-refresh (setTimeout-based) dies during long
 * inactivity. This forces a session check the moment the app
 * becomes visible again, before the user hits a protected route
 * with an expired token.
 */
export function AuthRefreshListener() {
  const router = useRouter();
  const isRefreshing = useRef(false);

  useEffect(() => {
    const supabase = createClient();

    const handleVisibilityChange = async () => {
      if (document.visibilityState !== "visible") return;

      // Only protected pages need a session. Signed-out visitors on
      // /login, /privacy etc. must not be told their session ended.
      if (!window.location.pathname.startsWith("/dashboard")) return;

      // Avoid overlapping refresh calls (e.g. rapid tab switches),
      // which can race with Supabase's token rotation and invalidate
      // a refresh token that's already in flight.
      if (isRefreshing.current) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return; // no point calling out if the OS says we're offline
      }

      isRefreshing.current = true;
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          console.error("Session refresh on resume failed:", error.message);
          return;
        }

        // Session is gone/expired and couldn't be silently refreshed —
        // send them to login with a clear reason instead of leaving
        // them on a page that will just fail on the next request.
        if (!data.session) {
          router.push("/login?reason=session-expired");
        }
      } catch (err) {
        console.error("Unexpected error refreshing session:", err);
      } finally {
        isRefreshing.current = false;
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", handleVisibilityChange);
    };
  }, [router]);

  return null;
}
