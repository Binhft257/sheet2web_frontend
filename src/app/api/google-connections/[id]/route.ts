import { proxyBackendRequest } from "../../_utils/backend-proxy";
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxyBackendRequest({
    request,
    method: "DELETE",
    backendPath: `/api/google-connections/${encodeURIComponent(id)}`,
    fallbackMessage: "Không thể ngắt kết nối Google.",
  });
}
