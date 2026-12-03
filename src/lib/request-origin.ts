/** Cookie-authenticated mutations must originate from the application. OAuth redirects are GETs. */
export function isTrustedRequestOrigin(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  // The reverse proxy can expose an internal URL to Next.js. Trust the
  // configured public origin in production, never client-supplied host headers.
  const applicationUrl =
    process.env.NODE_ENV === "production"
      ? process.env.AUTH_URL || process.env.NEXTAUTH_URL
      : request.url;
  if (!applicationUrl) return false;
  try {
    const expected = new URL(applicationUrl);
    return (
      (expected.protocol === "https:" || expected.protocol === "http:") &&
      origin === expected.origin
    );
  } catch {
    return false;
  }
}
