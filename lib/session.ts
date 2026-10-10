import type { LoginResponse } from "@/lib/api";

const SESSION_STORAGE_KEY = "ordra.session";

export type StoredSession = LoginResponse & {
  savedAt: string;
};

export function saveSession(session: LoginResponse) {
  window.localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      ...session,
      savedAt: new Date().toISOString(),
    } satisfies StoredSession),
  );
}

export function readSession(): StoredSession | null {
  const rawSession = window.localStorage.getItem(SESSION_STORAGE_KEY);

  if (!rawSession) {
    return null;
  }

  try {
    return JSON.parse(rawSession) as StoredSession;
  } catch {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
}
