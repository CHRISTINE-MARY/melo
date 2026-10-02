import { API_URL, USE_MOCK_API } from "./config";

export { USE_MOCK_API };

export interface AppSession {
  email?: string;
}

const MOCK_SESSION_KEY = "foodrev.mockSession";
type Listener = (session: AppSession | null) => void;
const mockListeners = new Set<Listener>();

function readMockSession(): AppSession | null {
  try {
    return localStorage.getItem(MOCK_SESSION_KEY) ? { email: "demo@example.com" } : null;
  } catch {
    return null;
  }
}

export const authClient = {
  async getSession(): Promise<AppSession | null> {
    if (USE_MOCK_API) return readMockSession();
    return null;
  },

  async refreshSession(): Promise<boolean> {
    if (USE_MOCK_API) return readMockSession() != null;
    try {
      const res = await fetch(`${API_URL}/api/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  onChange(listener: Listener): () => void {
    if (!USE_MOCK_API) return () => {};
    mockListeners.add(listener);
    return () => mockListeners.delete(listener);
  },

  async signInWithGoogle(): Promise<void> {
    if (USE_MOCK_API) {
      try {
        localStorage.setItem(MOCK_SESSION_KEY, "1");
      } catch {}
      const session = readMockSession() ?? { email: "demo@example.com" };
      mockListeners.forEach((listener) => listener(session));
      return;
    }
    window.location.assign(`${API_URL}/api/auth/google`);
  },

  async signOut(): Promise<void> {
    if (USE_MOCK_API) {
      try {
        localStorage.removeItem(MOCK_SESSION_KEY);
      } catch {}
      mockListeners.forEach((listener) => listener(null));
      return;
    }
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Clearing local auth state still signs the UI out if the server is unreachable.
    }
  },
};
