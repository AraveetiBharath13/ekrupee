/**
 * Auth state + helpers for admin pages only.
 * REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
 */
import { useEffect, useState, useCallback } from "react";
import { api } from "./api";

export function useAuth() {
  // null = checking, false = unauthenticated, object = user
  const [user, setUser] = useState(null);

  const checkAuth = useCallback(async () => {
    // CRITICAL: skip /me if we're returning from OAuth callback — AuthCallback will handle it.
    if (window.location.hash?.includes("session_id=")) {
      setUser(null);
      return;
    }
    try {
      const me = await api.authMe();
      setUser(me);
    } catch {
      setUser(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return { user, setUser, refresh: checkAuth };
}

export function loginWithEmergent() {
  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  const redirectUrl = window.location.origin + "/admin/callback";
  window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
}

export async function logout() {
  try {
    await api.authLogout();
  } catch {}
  window.location.href = "/admin/login";
}
