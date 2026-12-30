const ALLOWED_OFFICIAL_DOMAINS = [
  'kemendikdasmen.go.id',
  'pendidikan.go.id',
] as const;

const EXACT_OFFICIAL_HOSTS = new Set<string>(['static-sc.cloudapp.web.id']);

function matchesDomainOrSubdomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

export function isSafeOfficialUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (EXACT_OFFICIAL_HOSTS.has(host)) return true;
    return ALLOWED_OFFICIAL_DOMAINS.some((domain) =>
      matchesDomainOrSubdomain(host, domain)
    );
  } catch {
    return false;
  }
}
