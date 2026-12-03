import { proxyBackendRequest } from "@/src/app/api/_utils/backend-proxy";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  return proxyBackendRequest({
    request,
    backendPath: `/api/v/${encodeURIComponent(slug)}/embed`,
    method: "GET",
    requireAuth: false,
    conditional: true,
    fallbackMessage: "Không thể tải bảng nhúng.",
  });
}
