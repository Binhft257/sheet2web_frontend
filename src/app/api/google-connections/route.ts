import { proxyBackendRequest } from "../_utils/backend-proxy";
export async function GET(request: Request) {
  return proxyBackendRequest({
    request,
    method: "GET",
    backendPath: "/api/google-connections",
    fallbackMessage: "Không thể tải kết nối Google.",
  });
}
