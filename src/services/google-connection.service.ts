import { apiClient } from "@/src/lib/api";
import { extractServiceErrorMessage } from "./service-utils";
import type { GoogleConnectionsResponse } from "@/src/types/google-connection";

export async function getGoogleConnections(): Promise<GoogleConnectionsResponse> {
  try {
    return (
      await apiClient.get<GoogleConnectionsResponse>("/google-connections")
    ).data;
  } catch (error) {
    throw new Error(
      extractServiceErrorMessage(error, "Không thể tải kết nối Google."),
    );
  }
}
export async function authorizeGoogle(): Promise<string> {
  try {
    return (
      await apiClient.post<{ url: string }>("/google-connections/authorize")
    ).data.url;
  } catch (error) {
    throw new Error(
      extractServiceErrorMessage(error, "Không thể bắt đầu kết nối Google."),
    );
  }
}
export async function authorizeGooglePopup(): Promise<{
  url: string;
  channel: string;
}> {
  try {
    return (
      await apiClient.post<{ url: string; channel: string }>(
        "/google-connections/authorize",
        { popup: true },
      )
    ).data;
  } catch (error) {
    throw new Error(
      extractServiceErrorMessage(error, "Không thể kết nối Google."),
    );
  }
}
export async function disconnectGoogle(id: string): Promise<void> {
  try {
    await apiClient.delete(`/google-connections/${encodeURIComponent(id)}`);
  } catch (error) {
    throw new Error(
      extractServiceErrorMessage(error, "Không thể ngắt kết nối Google."),
    );
  }
}
