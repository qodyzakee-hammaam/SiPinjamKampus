/**
 * Domains from ALLOWED_EMAIL_DOMAINS; each entry also allows its subdomains.
 * An empty list disables the restriction (local development).
 */
export function allowedEmailDomains(): string[] {
  return (process.env.ALLOWED_EMAIL_DOMAINS ?? "")
    .toLowerCase()
    .split(",")
    .map((entry) => entry.trim().replace(/^@/, ""))
    .filter(Boolean);
}

export function isAllowedEmailDomain(email: string): boolean {
  const domains = allowedEmailDomains();
  if (domains.length === 0) return true;
  const domain = email.toLowerCase().split("@")[1] ?? "";
  return domains.some(
    (allowed) => domain === allowed || domain.endsWith(`.${allowed}`),
  );
}
