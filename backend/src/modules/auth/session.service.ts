import { createClient, type Session } from "@supabase/supabase-js";
import { supabaseAdmin } from "../../lib/supabase";
import type { GoogleProfile } from "./google-oauth";

function authClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and a Supabase key are required to issue sessions");
  }
  return createClient(url, key, {
    global: {
      fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(12_000) }),
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function isDuplicateUser(error: { message?: string; code?: string }) {
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();
  return (
    code === "email_exists" ||
    message.includes("already been registered") ||
    message.includes("already exists")
  );
}

function profileMetadata(profile: GoogleProfile) {
  return {
    full_name: profile.name,
    name: profile.name,
    avatar_url: profile.picture,
    google_sub: profile.sub,
  };
}

/** Issue a Supabase session for a Google account we have already verified. */
export async function createSessionForGoogleUser(idToken: string, profile: GoogleProfile): Promise<Session> {
  const client = authClient();
  const idTokenSignIn = await client.auth.signInWithIdToken({
    provider: "google",
    token: idToken,
  });
  if (!idTokenSignIn.error && idTokenSignIn.data.session) {
    return idTokenSignIn.data.session;
  }

  if (idTokenSignIn.error) {
    console.error("Supabase Google sign-in unavailable:", idTokenSignIn.error.message);
  }
  return sessionFromVerifiedEmail(profile);
}

async function sessionFromVerifiedEmail(profile: GoogleProfile): Promise<Session> {
  const metadata = profileMetadata(profile);
  let link = await supabaseAdmin.auth.admin.generateLink({
    type: "magiclink",
    email: profile.email,
    options: { data: metadata },
  });

  if (link.error) {
    const created = await supabaseAdmin.auth.admin.createUser({
      email: profile.email,
      email_confirm: true,
      user_metadata: metadata,
    });
    if (created.error && !isDuplicateUser(created.error)) {
      throw created.error;
    }
    link = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: profile.email,
    });
  }

  const properties = link.data?.properties;
  const user = link.data?.user;
  if (link.error || !properties?.email_otp || !user) {
    throw link.error ?? new Error("Could not create a sign-in session");
  }

  const otpType =
    properties.verification_type === "signup" || properties.verification_type === "invite"
      ? properties.verification_type
      : "magiclink";

  const client = authClient();
  let verified = properties.hashed_token
    ? await client.auth.verifyOtp({
        token_hash: properties.hashed_token,
        type: otpType,
      })
    : { data: { session: null, user: null }, error: null };

  if ((verified.error || !verified.data.session) && properties.email_otp) {
    console.error(
      "Session token hash verify failed:",
      verified.error?.message ?? "no session",
    );
    verified = await client.auth.verifyOtp({
      email: profile.email,
      token: properties.email_otp,
      type: otpType,
    });
  }

  if (verified.error || !verified.data.session) {
    throw verified.error ?? new Error("Could not verify the sign-in session");
  }

  const updated = await supabaseAdmin.auth.admin.updateUserById(user.id, {
    user_metadata: { ...user.user_metadata, ...metadata },
  });
  if (updated.error) {
    console.error("Could not refresh Google profile metadata:", updated.error.message);
  }

  return verified.data.session;
}

export async function refreshAuthSession(refreshToken: string): Promise<Session | null> {
  const { data, error } = await authClient().auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) return null;
  return data.session;
}

export async function revokeAuthSession(accessToken: string): Promise<void> {
  const { error } = await supabaseAdmin.auth.admin.signOut(accessToken);
  if (error) console.error("Sign-out revoke failed:", error.message);
}
