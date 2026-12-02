export const POST_AUTH_REDIRECT_KEY = "quest:post-auth-redirect";

function isSafePath(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//");
}

export function readPostAuthRedirect(): string | null {
  try {
    const stored = window.sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
    return stored && isSafePath(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function hasPostAuthRedirect(): boolean {
  try {
    return window.sessionStorage.getItem(POST_AUTH_REDIRECT_KEY) !== null;
  } catch {
    return false;
  }
}

export function setPostAuthRedirect(path: string): void {
  if (!isSafePath(path)) return;
  try {
    window.sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, path);
  } catch {
    // Storage may be unavailable; fall back to the default destination.
  }
}

export function clearPostAuthRedirect(): void {
  try {
    window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
