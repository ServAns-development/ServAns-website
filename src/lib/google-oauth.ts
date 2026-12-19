export const GOOGLE_OAUTH_COOKIE = "servans_google_oauth";

/** Google OAuth credentials, read at request time. */
export function googleClientId(): string {
  return process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
}

export function googleClientSecret(): string {
  return process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
}

export function googleConfigured(): boolean {
  return Boolean(googleClientId() && googleClientSecret());
}

/** The public callback URL registered in the Google Cloud console. */
export function googleRedirectUri(origin?: string): string {
  const explicit = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (explicit) {
    return explicit;
  }
  const base = (process.env.APP_URL?.trim() || origin || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}/api/auth/google/callback`;
}

/** User-facing explanation for the `?google=` result code on sign-in pages. */
export function googleOAuthMessage(code: string | null | undefined): string | null {
  switch (code) {
    case "cancelled":
      return "Google sign-in was cancelled.";
    case "state":
      return "Google sign-in expired or could not be verified. Please try again.";
    case "unverified":
      return "Your Google account email address is not verified, so it cannot be used to sign in.";
    case "conflict":
      return "That email address is already linked to a different Google account.";
    case "unconfigured":
      return "Google sign-in is not configured on this server right now.";
    case "failed":
      return "We could not sign you in with Google. Please try again.";
    default:
      return null;
  }
}
