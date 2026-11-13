import { proxyBackendRequest } from "../../_utils/backend-proxy";
import { NextResponse } from "next/server";
import {
  POPUP_COOKIE,
  popupChannel,
  popupCookieOptions,
} from "../popup-response";

export async function POST(request: Request) {
  let popup = false;
  try {
    const text = await request.text();
    popup = text ? JSON.parse(text).popup === true : false;
  } catch {
    return NextResponse.json(
      { message: "Yêu cầu không hợp lệ." },
      { status: 400 },
    );
  }
  const response = await proxyBackendRequest({
    request,
    method: "POST",
    backendPath: "/api/google-connections/authorize",
    fallbackMessage: "Không thể kết nối Google.",
  });
  if (!response.ok) return response;
  if (!popup) {
    response.cookies.set(POPUP_COOKIE, "", {
      ...popupCookieOptions,
      maxAge: 0,
    });
    return response;
  }
  const payload = (await response.json()) as { url: string };
  let authorization: URL;
  try {
    authorization = new URL(payload.url);
  } catch {
    return NextResponse.json(
      { message: "Không thể mở kết nối Google." },
      { status: 502 },
    );
  }
  const state = authorization.searchParams.get("state");
  if (authorization.origin !== "https://accounts.google.com" || !state) {
    return NextResponse.json(
      { message: "Không thể mở kết nối Google." },
      { status: 502 },
    );
  }
  const channel = popupChannel(state);
  const result = NextResponse.json({ url: payload.url, channel });
  result.headers.set("Cache-Control", "no-store");
  result.cookies.set(POPUP_COOKIE, channel, popupCookieOptions);
  return result;
}
