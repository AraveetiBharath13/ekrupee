import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/Button";
import { loginWithGoogle } from "../lib/auth";

export default function AdminLogin() {
  const { state } = useLocation();
  const navigate = useNavigate();

  // Support ?error=... query param from backend OAuth callback bounce-back
  const params = new URLSearchParams(window.location.search);
  const errorFromUrl = params.get("error");
  const errorMsg = state?.error || errorFromUrl;

  return (
    <main className="min-h-screen bg-ink-50 flex items-center justify-center p-4" data-testid="admin-login">
      <button
        onClick={() => navigate("/")}
        className="absolute top-6 left-6 text-sm text-ink-500 hover:text-ink-900 flex items-center gap-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to campaign
      </button>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white rounded-[28px] shadow-soft border border-ink-100 p-10 w-full max-w-md"
      >
        <div className="h-12 w-12 rounded-2xl bg-brand-green-soft flex items-center justify-center mb-6">
          <Lock className="h-5 w-5 text-brand-green-dark" />
        </div>

        <div className="text-[11px] font-semibold tracking-[0.22em] uppercase text-brand-green-dark mb-2">
          Admin access
        </div>
        <h1 className="font-display text-3xl text-ink-900 leading-tight">
          Sign in to manage campaigns.
        </h1>
        <p className="text-sm text-ink-400 mt-3 mb-6">
          Only verified admins (allowlisted Google accounts) can create and approve EkRupee
          campaigns. Donors don't need an account.
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-700" data-testid="admin-login-error">
            {errorMsg}
          </div>
        )}

        <Button
          onClick={() => loginWithGoogle("/admin")}
          size="lg"
          className="w-full"
          data-testid="google-login-btn"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M21.35 11.1H12v3.2h5.35c-.24 1.4-1.66 4.1-5.35 4.1A6 6 0 1112 6c1.71 0 2.86.73 3.51 1.36l2.4-2.32C16.31 3.62 14.34 2.6 12 2.6 6.69 2.6 2.4 6.89 2.4 12.2S6.69 21.8 12 21.8c6.92 0 9.6-4.85 9.6-7.36 0-.5-.06-.88-.13-1.34z"
            />
          </svg>
          Continue with Google
        </Button>

        <div className="mt-6 text-[11px] text-ink-300 text-center">
          By signing in you agree to EkRupee's admin terms of use.
        </div>
      </motion.div>
    </main>
  );
}
