import { proxyBackendRequest } from "@/src/app/api/_utils/backend-proxy";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxyBackendRequest({
    request,
    method: "GET",
    backendPath: `/api/views/${encodeURIComponent(id)}/edit-context`,
    fallbackMessage: "Không thể mở chế độ sửa dữ liệu.",
  });
}
