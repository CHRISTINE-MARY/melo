import { Router, type Response } from "express";
import { frontendUrl, googleOAuthConfig } from "../../lib/env";
import {
  clearOAuthCookies,
  clearSessionCookies,
  randomUrlSafe,
  readAccessToken,
  readOAuthCookies,
  readRefreshToken,
  safeEqual,
  setOAuthCookies,
  setSessionCookies,
} from "../../lib/auth-cookies";
import { supabaseAdmin } from "../../lib/supabase";
import { AuthenticatedRequest, requireAuth } from "../../middleware/auth";
import { exchangeGoogleCode, googleAuthorizeUrl } from "./google-oauth";
import { createSessionForGoogleUser, refreshAuthSession, revokeAuthSession } from "./session.service";

export const authRouter = Router();

function redirectWithError(res: Response, code: string) {
  clearOAuthCookies(res);
  res.redirect(`${frontendUrl()}/auth/callback?error=${encodeURIComponent(code)}`);
}

authRouter.get("/google", (_req, res) => {
  if (!googleOAuthConfig().configured) {
    redirectWithError(res, "oauth_not_configured");
    return;
  }

  const state = randomUrlSafe();
  const verifier = randomUrlSafe(48);
  setOAuthCookies(res, state, verifier);
  res.redirect(googleAuthorizeUrl(state, verifier));
});

authRouter.get("/google/callback", async (req, res) => {
  const oauthError = typeof req.query.error === "string" ? req.query.error : "";
  if (oauthError) {
    redirectWithError(res, oauthError === "access_denied" ? "access_denied" : "signin_failed");
    return;
  }

  const code = typeof req.query.code === "string" ? req.query.code : "";
  const state = typeof req.query.state === "string" ? req.query.state : "";
  const saved = readOAuthCookies(req);
  clearOAuthCookies(res);

  if (!code || !state || !saved.state || !saved.verifier || !safeEqual(state, saved.state)) {
    redirectWithError(res, "invalid_state");
    return;
  }

  try {
    const { profile, idToken } = await exchangeGoogleCode(code, saved.verifier);
    if (!profile.emailVerified) {
      redirectWithError(res, "email_unverified");
      return;
    }

    const session = await createSessionForGoogleUser(idToken, profile);
    setSessionCookies(res, session);
    res.redirect(`${frontendUrl()}/auth/callback`);
  } catch (error) {
    console.error("Google callback failed:", error instanceof Error ? error.message : error);
    redirectWithError(res, "signin_failed");
  }
});

authRouter.post("/refresh", async (req, res) => {
  const refreshToken = readRefreshToken(req);
  if (!refreshToken) {
    clearSessionCookies(res);
    return res.status(401).json({ message: "Missing refresh token" });
  }

  try {
    const session = await refreshAuthSession(refreshToken);
    if (!session) {
      clearSessionCookies(res);
      return res.status(401).json({ message: "Invalid or expired refresh token" });
    }
    setSessionCookies(res, session);
    return res.json({ authenticated: true });
  } catch (error) {
    console.error("Refresh failed:", error instanceof Error ? error.message : error);
    clearSessionCookies(res);
    return res.status(401).json({ message: "Invalid or expired refresh token" });
  }
});

authRouter.post("/logout", async (req, res) => {
  const accessToken = readAccessToken(req);
  clearSessionCookies(res);
  if (accessToken) {
    try {
      await revokeAuthSession(accessToken);
    } catch (error) {
      console.error("Logout failed:", error instanceof Error ? error.message : error);
    }
  }
  return res.json({ ok: true });
});

authRouter.get("/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;

    const { data: customer, error } = await supabaseAdmin
      .from("customers")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      console.error(error);
      return res.status(500).json({ message: "Failed to fetch customer" });
    }

    return res.json({
      authenticated: true,
      user: {
        id: req.user!.id,
        email: req.user!.email,
        name: req.user!.name,
      },
      profileComplete: !!customer,
      customer,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to load account" });
  }
});
