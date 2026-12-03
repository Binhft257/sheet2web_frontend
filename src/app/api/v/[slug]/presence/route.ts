import { proxyBackendRequest } from "@/src/app/api/_utils/backend-proxy";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  return proxyBackendRequest({
    request,
    backendPath: `/api/v/${encodeURIComponent(slug)}/presence`,
    method: "POST",
    requireAuth: false,
    forwardRequestBody: true,
    forwardSearch: true,
    fallbackMessage: "Chưa thể cập nhật số người xem.",
  });
}
