import { isTrustedRequestOrigin } from "@/src/lib/request-origin";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

type ApiErrorResponse = {
  message?: string | string[];
  code?: unknown;
};

type BackendProxyOptions = {
  request: Request;
  backendPath: string;
  method: "GET" | "POST" | "PATCH" | "DELETE";
  fallbackMessage: string;
  body?: unknown;
  forwardRequestBody?: boolean;
  forwardSearch?: boolean;
  invalidBodyMessage?: string;
  requireAuth?: boolean;
  conditional?: boolean;
};

function extractErrorMessage(payload: unknown, fallbackMessage: string) {
  if (!payload || typeof payload !== "object") {
    return fallbackMessage;
  }

  const message = (payload as ApiErrorResponse).message;
  if (Array.isArray(message)) {
    const firstMessage = message[0];
    return typeof firstMessage === "string" && firstMessage.trim()
      ? firstMessage
      : fallbackMessage;
  }

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  return fallbackMessage;
}

export async function proxyBackendRequest({
  request,
  backendPath,
  method,
  fallbackMessage,
  body,
  forwardRequestBody = false,
  forwardSearch = false,
  invalidBodyMessage = "Dữ liệu gửi lên không hợp lệ.",
  requireAuth = true,
  conditional = false,
}: BackendProxyOptions) {
  try {
    if (!isTrustedRequestOrigin(request))
      return NextResponse.json(
        { message: "Nguồn gửi yêu cầu không hợp lệ." },
        { status: 403 },
      );
    const baseApiUrl = process.env.API_URL;
    if (!baseApiUrl) {
      return NextResponse.json(
        { message: "Thiếu cấu hình API_URL." },
        { status: 500 },
      );
    }

    const session = await auth();
    if (requireAuth && !session?.accessToken) {
      return NextResponse.json(
        { message: "Chưa được xác thực." },
        { status: 401 },
      );
    }

    let requestBody = body;
    if (forwardRequestBody) {
      try {
        requestBody = await request.json();
      } catch {
        return NextResponse.json(
          { message: invalidBodyMessage },
          { status: 400 },
        );
      }
    }

    const search = forwardSearch ? new URL(request.url).search : "";
    const backendResponse = await fetch(
      `${baseApiUrl}${backendPath}${search}`,
      {
        method,
        cache: "no-store",
        headers: {
          Accept: "application/json",
          ...(conditional && request.headers.get("if-none-match")
            ? { "If-None-Match": request.headers.get("if-none-match")! }
            : {}),
          ...(session?.accessToken
            ? { Authorization: `Bearer ${session.accessToken}` }
            : {}),
          ...(requestBody === undefined
            ? {}
            : { "Content-Type": "application/json" }),
        },
        body:
          requestBody === undefined ? undefined : JSON.stringify(requestBody),
      },
    );

    const responseHeaders = conditional
      ? {
          ...(backendResponse.headers.get("etag")
            ? { ETag: backendResponse.headers.get("etag")! }
            : {}),
          "Cache-Control": "private, no-cache",
          Vary: "Cookie",
        }
      : undefined;
    if (conditional && backendResponse.status === 304)
      return new NextResponse(null, { status: 304, headers: responseHeaders });

    let payload: unknown = null;
    try {
      payload = await backendResponse.json();
    } catch {
      payload = null;
    }

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractErrorMessage(payload, fallbackMessage),
          ...(payload &&
          typeof payload === "object" &&
          (payload as ApiErrorResponse).code === "GOOGLE_SHEETS_ACCESS_REQUIRED"
            ? { code: "GOOGLE_SHEETS_ACCESS_REQUIRED" }
            : {}),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(payload ?? { ok: true }, {
      status: backendResponse.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json({ message: fallbackMessage }, { status: 500 });
  }
}
