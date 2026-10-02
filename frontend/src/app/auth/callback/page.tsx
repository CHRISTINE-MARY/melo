"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AuthRedirect, FullScreenLoader } from "@/components/layout/AuthRedirect";

const OAUTH_ERRORS: Record<string, string> = {
  access_denied: "Google sign-in was cancelled.",
  invalid_state: "That sign-in attempt expired. Please try again.",
  email_unverified: "Your Google account email isn't verified.",
  oauth_not_configured: "Google sign-in isn't configured on the server yet.",
  signin_failed: "Couldn't finish signing you in. Please try again.",
};

function CallbackResult() {
  const code = useSearchParams().get("error");
  const oauthError = code ? (OAUTH_ERRORS[code] ?? "Sign-in didn't complete. Please try again.") : null;

  if (oauthError) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <p className="font-semibold text-stone-900">Sign-in didn&apos;t complete</p>
          <p className="mt-1 text-sm text-stone-600">{oauthError}</p>
          <Link href="/login" className="mt-4 inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700">
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  return <AuthRedirect allow={[]}>{null}</AuthRedirect>;
}

/** Backend finishes Google OAuth, sets the session cookie, then redirects here. */
export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<FullScreenLoader label="Signing you in..." />}>
      <CallbackResult />
    </Suspense>
  );
}
