const ALLOWED_HOSTS = new Set(['blog.example-blog.test']);

export function safeRedirectTarget(raw: string | null, origin: string): string {
  if (!raw) return '/';
  try {
    const url = new URL(raw, origin);
    if (url.origin === origin || ALLOWED_HOSTS.has(url.host)) {
      return url.pathname + url.search;
    }
  } catch {
    return '/';
  }
  return '/';
}
