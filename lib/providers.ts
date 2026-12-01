export type SocialProvider = "google" | "github";

/** Providers whose credentials are set in the environment. Server-side only. */
export function enabledProviders(): SocialProvider[] {
  const list: SocialProvider[] = [];
  if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) list.push("google");
  if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) list.push("github");
  return list;
}
