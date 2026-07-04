/**
 * Auth state + helpers for admin pages only.
 * REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
 */
import { useEffect, useState, useCallback } from "react";
import { api } from "./api";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export function useAuth() {
  // null = checking, false = unauthenticated, object = user
  const [user, setUser] = useState(null);

  const checkAuth = useCallback(async () => {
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

export function loginWithGoogle(nextPath = "/admin") {
  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  const url = `${BACKEND_URL}/api/auth/google/login?next=${encodeURIComponent(nextPath)}`;
  window.location.href = url;
}

export async function logout() {
  try {
    await api.authLogout();
  } catch {}
  window.location.href = "/admin/login";
}
