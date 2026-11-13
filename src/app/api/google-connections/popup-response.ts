import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { appPath } from "@/src/lib/app-path";

export const POPUP_COOKIE = "sheet2web-google-popup";
export const popupCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: appPath("/api/google-connections"),
  maxAge: 600,
};

export function popupChannel(state: string): string {
  return createHash("sha256").update(state).digest("hex");
}

export function popupResponse(
  channel: string,
  status: "connected" | "failed" | "cancelled",
  connectionId?: string,
) {
  const nonce = randomBytes(16).toString("base64");
  // Only server-generated identifiers/status are sent; never Google codes or tokens.
  const payload = JSON.stringify({
    type: "sheet2web-google-connection",
    channel,
    status,
    connectionId,
  }).replace(/</g, "\\u003c");
  const response = new NextResponse(
    `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Kết nối Google</title><body><p>${status === "connected" ? "Đã kết nối Google." : status === "cancelled" ? "Đã hủy kết nối." : "Không thể kết nối Google. Vui lòng thử lại."}</p><p>Bạn có thể đóng cửa sổ này.</p><script nonce="${nonce}">
    const result = ${payload};
    if (window.opener) window.opener.postMessage(result, window.location.origin);
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(result.channel);
      channel.postMessage(result);
      setTimeout(() => channel.close(), 250);
    }
    setTimeout(() => window.close(), 300);
  </script></body></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'`,
      },
    },
  );
  response.cookies.set(POPUP_COOKIE, "", { ...popupCookieOptions, maxAge: 0 });
  return response;
}
