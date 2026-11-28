import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { completeAuthRedirect } from "@/services/auth.service";
import { ROUTES } from "@/lib/constants";
import { useLanguage } from "@/hooks/useLanguage";
import { AuthFormAlert } from "./AuthFormAlert";

/**
 * Where to go after sign-in. `next` comes from the URL, so only a same-origin path is allowed: it must start with
 * one "/" and not "//" or "/\" (both read as another host). Anything else goes to the dashboard.
 */
export function safeNextPath(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return ROUTES.DASHBOARD;
  return next;
}

/**
 * AuthCallbackPage — handles the OAuth redirect from Google (and email magic
 * links / password-reset links) after Supabase's PKCE flow.
 *
 * Supabase PKCE flow returns:
 *   https://drivemy-rho.vercel.app/auth/callback?code=<auth_code>
 *
 * The Supabase client swaps that one-time code (or reads the #access_token of
 * an implicit link) by itself as it starts, so this page only waits for that
 * (completeAuthRedirect) and never makes its own exchange. Whether the learner
 * is signed in is decided by the session Supabase returns, never by anything in
 * the URL; the URL only says where to go next, and that is checked first.
 */
export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function handleCallback() {
      const params = new URLSearchParams(window.location.search);
      const errorParam = params.get("error");
      const errorDescription = params.get("error_description");
      const nextUrl = safeNextPath(params.get("next"));

      const sanitizeError = (msg: string | null) => {
        if (!msg) return t("auth.error.generic");
        const lower = msg.toLowerCase();
        if (lower.includes("invalid_grant") || lower.includes("invalid login")) return t("auth.error.invalidCredentials");
        if (lower.includes("already registered") || lower.includes("already exists")) return t("auth.error.emailInUse");
        return t("auth.error.generic");
      };

      // ── Handle OAuth error returned by provider ──────────────────────────
      // This only chooses which message to show; it never grants access.
      if (errorParam) {
        setError(sanitizeError(errorDescription ?? errorParam));
        return;
      }

      // ── Wait for the client's own exchange, then trust only its session ──
      let session: Awaited<ReturnType<typeof completeAuthRedirect>>;
      try {
        session = await completeAuthRedirect();
      } catch (exchangeError) {
        if (!cancelled) setError(sanitizeError(exchangeError instanceof Error ? exchangeError.message : null));
        return;
      }
      if (cancelled) return;
      // onAuthStateChange (in AuthInit) updates the store.
      navigate(session ? nextUrl : ROUTES.AUTH, { replace: true });
    }

    handleCallback();
    return () => { cancelled = true; };
  }, [navigate]);

  if (error) {
    return (
      <div className="flex min-h-[60dvh] flex-col items-center justify-center p-6 space-y-4">
        <AuthFormAlert>{error}</AuthFormAlert>
        <button
          onClick={() => navigate(ROUTES.AUTH)}
          className="text-sm text-primary hover:underline"
        >
          {t("common.back")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60dvh] items-center justify-center p-6">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"
        aria-label="Authenticating..."
        role="status"
      />
    </div>
  );
}
