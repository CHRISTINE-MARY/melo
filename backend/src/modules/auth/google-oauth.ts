import { OAuth2Client } from "google-auth-library";
import { googleOAuthConfig } from "../../lib/env";
import { pkceChallenge } from "../../lib/auth-cookies";

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

export function googleAuthorizeUrl(state: string, codeVerifier: string): string {
  const { clientId, redirectUri } = googleOAuthConfig();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", pkceChallenge(codeVerifier));
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  url.searchParams.set("access_type", "online");
  return url.toString();
}

export async function exchangeGoogleCode(
  code: string,
  codeVerifier: string,
): Promise<{ profile: GoogleProfile; idToken: string }> {
  const { clientId, clientSecret, redirectUri } = googleOAuthConfig();
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
    code_verifier: codeVerifier,
  });

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const tokenJson = (await tokenRes.json()) as { id_token?: string; error?: string; error_description?: string };
  if (!tokenRes.ok || !tokenJson.id_token) {
    throw new Error(tokenJson.error_description || tokenJson.error || "Google token exchange failed");
  }

  const client = new OAuth2Client(clientId, clientSecret, redirectUri);
  const ticket = await client.verifyIdToken({
    idToken: tokenJson.id_token,
    audience: clientId,
  });
  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email) {
    throw new Error("Google account did not include an email");
  }

  return {
    idToken: tokenJson.id_token,
    profile: {
      sub: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: payload.email_verified === true,
      name: payload.name,
      picture: payload.picture,
    },
  };
}
