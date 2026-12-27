export const INVITE_HEADER = "x-invite-token";

/**
 * `allowed` is a comma-separated list of emails, or @domain entries.
 * An empty list allows nobody, so a missing setting never opens sign-up.
 */
export function isAllowedEmail(email: string, allowed: string | undefined) {
  const wanted = email.trim().toLowerCase();
  const domain = wanted.slice(wanted.lastIndexOf("@"));
  return (allowed ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .some((entry) => entry !== "" && (entry === wanted || entry === domain));
}

/** The token when `path` is an invite page, such as /gabung/abc. */
export function inviteTokenFrom(path: string) {
  return /^\/gabung\/([\w-]+)$/.exec(path)?.[1] ?? null;
}
