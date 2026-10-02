import { createHash, randomBytes, timingSafeEqual } from "crypto";
import type { Request, Response } from "express";

export const ACCESS_COOKIE = "fr_access";
export const REFRESH_COOKIE = "fr_refresh";
const STATE_COOKIE = "fr_oauth_state";
const VERIFIER_COOKIE = "fr_oauth_verifier";

const TEN_MINUTES_MS = 10 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function cookieBase() {
  const production = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: production,
    // Frontend and API are different sites in production, so Lax cookies are
    // not sent on credentialed fetch calls after the Google redirect.
    sameSite: production ? ("none" as const) : ("lax" as const),
    path: "/",
  };
}

export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;

  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key !== name) continue;
    const raw = part.slice(idx + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function randomUrlSafe(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function pkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function setOAuthCookies(res: Response, state: string, verifier: string) {
  const options = { ...cookieBase(), maxAge: TEN_MINUTES_MS };
  res.cookie(STATE_COOKIE, state, options);
  res.cookie(VERIFIER_COOKIE, verifier, options);
}

export function readOAuthCookies(req: Request) {
  return {
    state: readCookie(req, STATE_COOKIE),
    verifier: readCookie(req, VERIFIER_COOKIE),
  };
}

export function clearOAuthCookies(res: Response) {
  const options = cookieBase();
  res.clearCookie(STATE_COOKIE, options);
  res.clearCookie(VERIFIER_COOKIE, options);
}

export function setSessionCookies(
  res: Response,
  session: { access_token: string; refresh_token: string; expires_in?: number },
) {
  const accessMaxAge = (session.expires_in && session.expires_in > 0 ? session.expires_in : 3600) * 1000;
  res.cookie(ACCESS_COOKIE, session.access_token, { ...cookieBase(), maxAge: accessMaxAge });
  res.cookie(REFRESH_COOKIE, session.refresh_token, { ...cookieBase(), maxAge: THIRTY_DAYS_MS });
}

export function clearSessionCookies(res: Response) {
  const options = cookieBase();
  res.clearCookie(ACCESS_COOKIE, options);
  res.clearCookie(REFRESH_COOKIE, options);
}

export function readAccessToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    const token = header.slice("Bearer ".length).trim();
    if (token) return token;
  }
  return readCookie(req, ACCESS_COOKIE);
}

export function readRefreshToken(req: Request): string | undefined {
  return readCookie(req, REFRESH_COOKIE);
}
