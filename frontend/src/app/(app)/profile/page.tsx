"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";
import { Card, PageHeader } from "@/components/common/Card";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { LoadingBlock } from "@/components/common/Spinner";
import { useToast } from "@/components/common/Toast";
import { ProfileForm, profileFromCustomer } from "@/components/profile/ProfileForm";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import type { ProfileInput } from "@/types/api";

export default function ProfilePage() {
  const toast = useToast();
  const { signOut, user } = useAuth();
  const { profile, error, loading, reload, save } = useProfile();
  const [signingOut, setSigningOut] = useState(false);

  async function submit(input: ProfileInput) {
    await save(input);
    toast.success("Profile updated");
  }

  async function logout() {
    setSigningOut(true);
    await signOut(); // Supabase only; AuthRedirect sends us to /login
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Profile"
        action={
          <Button variant="secondary" onClick={logout} loading={signingOut} loadingText="Signing out...">
            Log out
          </Button>
        }
      />

      {error ? (
        <ErrorMessage error={error} onRetry={reload} title="Couldn't load your profile" />
      ) : loading || !profile ? (
        <LoadingBlock label="Loading profile..." />
      ) : (
        <Card className="p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-4 border-b border-stone-100 pb-6">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-xl font-semibold text-amber-800">
              {profile.name?.[0]?.toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-stone-900">{profile.name}</p>
              <p className="truncate text-sm text-stone-500">{profile.email ?? user?.email}</p>
            </div>
          </div>
          <ProfileForm key={profile.updated_at ?? profile.id} initial={profileFromCustomer(profile)} onSubmit={submit} submitLabel="Save Changes" />
        </Card>
      )}
    </div>
  );
}
