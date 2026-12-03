import { NextRequest, NextResponse } from "next/server";
import { proxyBackendRequest } from "../../_utils/backend-proxy";
import { appPath } from "@/src/lib/app-path";
import { applicationOrigin } from "@/src/lib/request-origin";
import {
  POPUP_COOKIE,
  popupChannel,
  popupCookieOptions,
  popupResponse,
} from "../popup-response";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code"),
    state = url.searchParams.get("state");
  let result: "connected" | "failed" | "cancelled" = "cancelled";
  let connectionId: string | undefined;
  if (code && state && !url.searchParams.has("error")) {
    const response = await proxyBackendRequest({
      request,
      method: "POST",
      backendPath: "/api/google-connections/callback",
      body: { code, state },
      fallbackMessage: "Không thể hoàn tất kết nối Google.",
    });
    result = response.ok ? "connected" : "failed";
    if (response.ok) {
      const payload = (await response.json()) as { id?: unknown };
      if (typeof payload.id === "string" && /^[a-f\d-]{36}$/i.test(payload.id))
        connectionId = payload.id;
    }
  }
  const channel = request.cookies.get(POPUP_COOKIE)?.value;
  if (state && channel && channel === popupChannel(state)) {
    return popupResponse(channel, result, connectionId);
  }
  const response = NextResponse.redirect(
    new URL(appPath(`/owner/data-sources?google=${result}`), applicationOrigin(request)),
    303,
  );
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.cookies.set(POPUP_COOKIE, "", { ...popupCookieOptions, maxAge: 0 });
  return response;
}
