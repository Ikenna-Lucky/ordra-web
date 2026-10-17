import { readSession } from "./session";

export async function withMutationRecovery<T>(
  path: string,
  method: string,
  body: unknown,
  accessToken: string | undefined,
  send: (key?: string) => Promise<T>,
): Promise<T> {
  if (
    typeof window === "undefined" ||
    !accessToken ||
    !["POST", "PATCH", "PUT", "DELETE"].includes(method) ||
    !/^\/(sales|purchasing|inventory|finance)(\/|$)/.test(path)
  )
    return send();
  const session = readSession();
  if (!session || session.accessToken !== accessToken)
    throw new Error("Sign in again before saving this action.");
  const scope = `ordra.pending:${session.tenantId}:${session.userId}:${method}:${path}`;
  if (!navigator.locks)
    throw new Error(
      "This browser cannot safely coordinate writes. Use a supported browser with a secure connection.",
    );
  return navigator.locks.request(scope, { ifAvailable: true }, async (lock) => {
    if (!lock)
      throw new Error(
        "This action is already running in another tab. Wait for its outcome before continuing.",
      );
    const bytes = new TextEncoder().encode(JSON.stringify(body ?? null));
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hash = Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    const raw = localStorage.getItem(scope);
    const pending = raw
      ? (JSON.parse(raw) as { key: string; hash: string })
      : null;
    if (pending && pending.hash !== hash)
      throw new Error(
        `An earlier action has an unconfirmed outcome (${pending.key}). Restore its original values to check it safely; do not submit a replacement.`,
      );
    const key = pending?.key ?? crypto.randomUUID();
    // Persist before sending; failure to persist must prevent the write.
    localStorage.setItem(scope, JSON.stringify({ key, hash }));
    try {
      const result = await send(key);
      localStorage.removeItem(scope);
      return result;
    } catch (error) {
      const failure = error as { status?: number; code?: string };
      if (
        !pending &&
        failure.status &&
        failure.status >= 400 &&
        failure.status < 500 &&
        !["OUTCOME_UNCONFIRMED", "IDEMPOTENCY_MISMATCH"].includes(
          failure.code ?? "",
        )
      ) {
        localStorage.removeItem(scope);
        throw error;
      }
      throw new Error(
        `The action's outcome is not confirmed (request ${key}). Keep the same values and retry to check the original request safely. Do not create a replacement. If this persists, ask your administrator to verify the record.`,
      );
    }
  });
}
