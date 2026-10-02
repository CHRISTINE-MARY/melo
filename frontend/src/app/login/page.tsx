"use client";

import { useState } from "react";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { Spinner } from "@/components/common/Spinner";
import { AuthRedirect } from "@/components/layout/AuthRedirect";
import { GlowWash } from "@/components/layout/GlowWash";
import { Logo } from "@/components/layout/Logo";
import { useAuth } from "@/hooks/useAuth";
import { USE_MOCK_API } from "@/lib/auth";

function LoginCard() {
  const { signInWithGoogle } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function signIn() {
    setPending(true);
    setError(null);
    try {
      await signInWithGoogle(); // redirects away on success
    } catch (err) {
      setError(err);
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative flex flex-col justify-center overflow-hidden px-6 py-12 sm:px-12">
        <GlowWash className="absolute inset-0" />
        <div className="relative mx-auto w-full max-w-sm">
          <Logo size="lg" />
          <h1 className="mt-10 text-3xl font-semibold tracking-tight text-stone-900">What should I eat with what I already have?</h1>
          <p className="mt-3 text-stone-600">
            Tell us what&apos;s in your kitchen. We&apos;ll suggest meals that fit your day&apos;s nutrition and keep track of how you&apos;re eating
            this week.
          </p>

          <button
            type="button"
            onClick={signIn}
            disabled={pending}
            className="mt-8 flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-stone-300 bg-white font-medium text-stone-800 shadow-sm transition-colors hover:bg-stone-50 disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? (
              <Spinner className="h-5 w-5" />
            ) : (
              <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
              </svg>
            )}
            {pending ? "Redirecting to Google..." : "Continue with Google"}
          </button>

          {error != null && (
            <div className="mt-4">
              <ErrorMessage error={error} compact />
            </div>
          )}
          {USE_MOCK_API && <p className="mt-4 text-center text-xs text-amber-700">Mock mode: sign-in is simulated and no data leaves your browser.</p>}
        </div>
      </div>
      <div className="kitchen-panel relative hidden overflow-hidden lg:block" aria-hidden="true">
        <div className="relative flex h-full flex-col justify-end p-12 text-emerald-50">
          <div className="grid max-w-md grid-cols-3 gap-3 text-5xl">
            {["🥬", "🍅", "🧅", "🥚", "🍚", "🥕"].map((e, i) => (
              <span
                key={e}
                className="float-tile flex aspect-square items-center justify-center rounded-2xl bg-white/10"
                style={{ animationDelay: `${i * 0.35}s` }}
              >
                {e}
              </span>
            ))}
          </div>
          <p className="mt-8 max-w-md text-lg">Breakfast, lunch, dinner, snacks and dessert, all from ingredients already in your pantry.</p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthRedirect allow={["signed-out"]}>
      <LoginCard />
    </AuthRedirect>
  );
}
