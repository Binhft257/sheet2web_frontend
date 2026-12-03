/** Resolve the public application address without trusting forwarded host headers. */
export function applicationOrigin(request: Request): string {
  const applicationUrl =
    process.env.NODE_ENV === "production"
      ? process.env.AUTH_URL || process.env.NEXTAUTH_URL
      : request.url;
  if (!applicationUrl) throw new Error("Missing public application URL.");
  const expected = new URL(applicationUrl);
  if (expected.protocol !== "https:" && expected.protocol !== "http:")
    throw new Error("Invalid public application URL.");
  return expected.origin;
}

/** Cookie-authenticated mutations must originate from the application. OAuth redirects are GETs. */
export function isTrustedRequestOrigin(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return origin === applicationOrigin(request);
  } catch {
    return false;
  }
}
