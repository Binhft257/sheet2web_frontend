/** Cookie-authenticated mutations must originate from the application. OAuth redirects are GETs. */
export function isTrustedRequestOrigin(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}
