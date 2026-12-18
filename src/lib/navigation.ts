/**
 * src/lib/navigation.ts
 *
 * Safe, validated return-path helpers for authentication and module navigation.
 * Ensures that selecting Academic -> Real Mode -> Login lands on /academic/real
 * and Career -> Real Mode -> Login lands on /career/real, even across browser
 * refreshes, auth failures, or email confirmation callbacks.
 */

export const SAFE_DEFAULT_PATH = "/modules";

const ALLOWED_EXACT_PATHS = new Set<string>([
  "/",
  "/modules",
  "/academic/demo",
  "/academic/real",
  "/career/demo",
  "/career/real",
  "/reset-password",
]);

const INTENDED_PATH_KEY = "gradepath_intended_next";

/**
 * Validates that a return path is a safe same-site route within GradePath.
 * Rejects protocol-relative URLs (//evil.com), external URLs, or unknown paths.
 */
export function validateReturnPath(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  // Strip query/hash when checking the pathname allowlist
  const pathname = trimmed.split(/[?#]/)[0];
  if (ALLOWED_EXACT_PATHS.has(pathname)) {
    return trimmed;
  }
  return null;
}

/** Persists the intended post-auth destination in sessionStorage (client-only). */
export function saveIntendedPath(path: string | null | undefined): void {
  if (typeof window === "undefined") return;
  const valid = validateReturnPath(path);
  if (!valid || valid === "/modules" || valid === "/") return;
  try {
    window.sessionStorage.setItem(INTENDED_PATH_KEY, valid);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/** Reads the persisted intended destination from sessionStorage (client-only). */
export function readIntendedPath(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(INTENDED_PATH_KEY);
    return validateReturnPath(raw);
  } catch {
    return null;
  }
}

/** Clears the persisted intended destination once the user reaches it. */
export function clearIntendedPath(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(INTENDED_PATH_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Resolves the post-auth destination:
 *   1. Validated `?next=` query parameter (and persists it)
 *   2. Persisted `gradepath_intended_next` from sessionStorage
 *   3. Safe default `/modules`
 */
export function resolveReturnPath(queryNext: string | null | undefined): string {
  const fromQuery = validateReturnPath(queryNext);
  if (fromQuery) {
    if (fromQuery !== "/modules" && fromQuery !== "/") {
      saveIntendedPath(fromQuery);
    }
    return fromQuery;
  }
  return readIntendedPath() ?? SAFE_DEFAULT_PATH;
}

/** Human-readable label for a module destination, shown on the login screen. */
export function describeDestination(path: string): {
  module: "academic" | "career" | null;
  label: string;
  demoHref: string;
} {
  if (path.startsWith("/academic/")) {
    return {
      module: "academic",
      label: "Academic Intelligence · Real Mode",
      demoHref: "/academic/demo",
    };
  }
  if (path.startsWith("/career/")) {
    return {
      module: "career",
      label: "Career Intelligence · Real Mode",
      demoHref: "/career/demo",
    };
  }
  return {
    module: null,
    label: "Choose your module after sign in",
    demoHref: "/modules",
  };
}
