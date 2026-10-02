"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/common/Button";
import { Spinner } from "@/components/common/Spinner";
import { useAuth, type AuthStatus } from "@/hooks/useAuth";

const DESTINATIONS: Record<Exclude<AuthStatus, "loading" | "error">, string> = {
  "signed-out": "/login",
  "needs-profile": "/profile-setup",
  ready: "/home",
};

export function FullScreenLoader({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-stone-500" role="status">
      <Spinner className="h-5 w-5 text-emerald-600" />
      {label}
    </div>
  );
}

function AuthError() {
  const { error, refreshMe, signOut } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
        <p className="font-semibold text-stone-900">We couldn&apos;t load your account</p>
        <p className="mt-1 text-sm text-stone-600">{error?.message ?? "Please try again."}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button onClick={() => void refreshMe()}>Try again</Button>
          <Button variant="secondary" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Renders children only when auth status is one of `allow`; otherwise redirects
 * to the right place for the current status (login, profile setup or home).
 */
export function AuthRedirect({ allow, children }: { allow: AuthStatus[]; children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const allowed = allow.includes(status);

  useEffect(() => {
    if (allowed || status === "loading" || status === "error") return;
    router.replace(DESTINATIONS[status]);
  }, [allowed, status, router]);

  if (allowed) return <>{children}</>;
  if (status === "error") return <AuthError />;
  return <FullScreenLoader />;
}
