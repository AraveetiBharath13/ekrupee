import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../lib/api";

/**
 * Handles the #session_id=... fragment after Emergent OAuth redirect.
 * REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
 */
export default function AuthCallback() {
  const navigate = useNavigate();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const hash = window.location.hash || "";
    const m = hash.match(/session_id=([^&]+)/);
    if (!m) {
      navigate("/admin/login", { replace: true });
      return;
    }
    const session_id = decodeURIComponent(m[1]);

    (async () => {
      try {
        const me = await api.authSession(session_id);
        // strip hash from URL
        window.history.replaceState(null, "", window.location.pathname);
        if (me.role === "admin") {
          navigate("/admin", { replace: true, state: { user: me } });
        } else {
          navigate("/admin/login", {
            replace: true,
            state: { error: "Your account is not authorized as admin." },
          });
        }
      } catch {
        navigate("/admin/login", { replace: true, state: { error: "Login failed." } });
      }
    })();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink-50">
      <div className="flex items-center gap-3 text-ink-500">
        <Loader2 className="h-5 w-5 animate-spin text-brand-green" />
        <span className="font-display text-lg">Signing you in…</span>
      </div>
    </div>
  );
}
