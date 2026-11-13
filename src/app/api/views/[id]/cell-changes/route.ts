import { proxyBackendRequest } from "@/src/app/api/_utils/backend-proxy";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxyBackendRequest({
    request,
    method: "POST",
    backendPath: `/api/views/${encodeURIComponent(id)}/cell-changes`,
    forwardRequestBody: true,
    fallbackMessage: "Chưa thể gửi thay đổi dữ liệu.",
  });
}
