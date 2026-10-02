/**
 * Browser calls stay on this site (`/api/...`). The Next server proxies them to
 * the backend so the session cookie is not dropped between two deployed hosts.
 */
export const API_URL = "";

export const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";
