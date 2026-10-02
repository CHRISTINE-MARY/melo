"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Card } from "@/components/common/Card";
import { useToast } from "@/components/common/Toast";
import { AuthRedirect } from "@/components/layout/AuthRedirect";
import { Logo } from "@/components/layout/Logo";
import { ProfileForm, profileFromCustomer } from "@/components/profile/ProfileForm";
import { useAuth } from "@/hooks/useAuth";
import { useCreateProfile } from "@/hooks/useProfile";
import type { ProfileInput } from "@/types/api";

function ProfileSetup() {
  const router = useRouter();
  const toast = useToast();
  const { user, status, signOut } = useAuth();
  const { create } = useCreateProfile();
  const submitted = useRef(false);

  // Already-complete profiles don't belong here (unless we just created it and are moving on).
  useEffect(() => {
    if (status === "ready" && !submitted.current) router.replace("/home");
  }, [status, router]);

  async function submit(input: ProfileInput) {
    submitted.current = true;
    try {
      await create(input);
    } catch (err) {
      submitted.current = false;
      throw err;
    }
    toast.success("Profile created. Let's check what's in your pantry.");
    // The backend seeds basic essentials when the customer row is created.
    router.replace("/pantry");
  }

  return (
    <div className="min-h-screen bg-stone-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <Logo />
          <button type="button" onClick={() => void signOut()} className="text-sm text-stone-500 hover:text-stone-800">
            Sign out
          </button>
        </div>
        <h1 className="mt-10 text-3xl font-semibold tracking-tight text-stone-900">Tell us about yourself</h1>
        <p className="mt-2 text-stone-600">
          This shapes your recipes and nutrition targets. {user?.email && <span className="text-stone-500">Signed in as {user.email}.</span>}
        </p>
        <Card className="mt-8 p-6 sm:p-8">
          <ProfileForm initial={profileFromCustomer(null, user?.name ?? "")} onSubmit={submit} submitLabel="Continue" savingLabel="Creating profile..." />
        </Card>
      </div>
    </div>
  );
}

export default function ProfileSetupPage() {
  return (
    <AuthRedirect allow={["needs-profile", "ready"]}>
      <ProfileSetup />
    </AuthRedirect>
  );
}
