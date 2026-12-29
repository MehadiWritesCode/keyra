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

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

async function getUserWithTimeout(
  supabase: ReturnType<typeof createServerClient>,
  timeoutMs: number,
) {
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("auth-check-timeout")), timeoutMs),
  );
  return Promise.race([supabase.auth.getUser(), timeoutPromise]);
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  // Lightweight fast-path: if there's no Supabase auth cookie at all,
  // skip the network call entirely for public/auth routes.
  const hasAuthCookie = request.cookies
    .getAll()
    // Large sessions are split into ".0", ".1" ... cookies.
    .some((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name));

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const isDashboardRoute = request.nextUrl.pathname.startsWith("/dashboard");
  const isAuthRoute =
    request.nextUrl.pathname.startsWith("/login") ||
    request.nextUrl.pathname.startsWith("/register");

  // No cookie + hitting a public/auth route: no need to call Supabase at all.
  if (!hasAuthCookie && !isDashboardRoute) {
    return supabaseResponse;
  }

  let user = null;
  let networkFailed = false;

  try {
    const {
      data: { user: fetchedUser },
      error,
    } = await getUserWithTimeout(supabase, 5000);

    if (error) {
      console.error("Auth error in proxy:", error.message);
    } else {
      user = fetchedUser;
    }
  } catch (err) {
    console.error("Proxy auth check failed, retrying once:", err);
    // One retry — mobile networks often succeed on the second try
    // right after resuming from background.
    try {
      const {
        data: { user: retriedUser },
        error: retryError,
      } = await getUserWithTimeout(supabase, 4000);

      if (retryError) {
        console.error("Auth error on retry:", retryError.message);
      } else {
        user = retriedUser;
      }
    } catch (retryErr) {
      console.error("Proxy auth retry also failed:", retryErr);
      networkFailed = true;
    }
  }

  if (!user && isDashboardRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    if (networkFailed) {
      url.searchParams.set("reason", "session-check-failed");
    } else if (hasAuthCookie) {
      // No cookie means they never signed in here, so nothing expired.
      url.searchParams.set("reason", "session-expired");
    }
    return NextResponse.redirect(url);
  }

  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard/vault";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
