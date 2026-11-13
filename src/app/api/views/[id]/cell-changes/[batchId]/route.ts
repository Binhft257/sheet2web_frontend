import { proxyBackendRequest } from "@/src/app/api/_utils/backend-proxy";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; batchId: string }> },
) {
  const { id, batchId } = await params;
  return proxyBackendRequest({
    request,
    method: "GET",
    backendPath: `/api/views/${encodeURIComponent(id)}/cell-changes/${encodeURIComponent(batchId)}`,
    fallbackMessage: "Chưa thể kiểm tra trạng thái lưu.",
  });
}
