import type { LoginResponse } from "@/lib/api";

const SESSION_STORAGE_KEY = "ordra.session.context";

export type StoredSession = LoginResponse & {
  savedAt: string;
};

export function saveSession(session: LoginResponse) {
  window.localStorage.removeItem("ordra.session");
  window.sessionStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      ...session,
      accessToken: "cookie-session",
      savedAt: new Date().toISOString(),
    } satisfies StoredSession),
  );
}

export function readSession(): StoredSession | null {
  window.localStorage.removeItem("ordra.session");
  const rawSession = window.sessionStorage.getItem(SESSION_STORAGE_KEY);

  if (!rawSession) {
    // Only the server can establish whether the HttpOnly session is valid.
    return {
      accessToken: "cookie-session",
      expiresAt: "",
      tenantId: "",
      userId: "",
      savedAt: "",
    };
  }

  try {
    return JSON.parse(rawSession) as StoredSession;
  } catch {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

export function clearSession() {
  window.localStorage.removeItem("ordra.session");
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
}
