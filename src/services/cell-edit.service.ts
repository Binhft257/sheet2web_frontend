import axios from "axios";
import { apiClient } from "@/src/lib/api";
import { extractServiceErrorMessage } from "./service-utils";
import type {
  CellChangeStatus,
  CellEditContext,
  SubmitCellChanges,
} from "@/src/types/cell-edit";

export class CellEditError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "CellEditError";
  }
}

export async function getCellEditContext(
  viewId: string,
): Promise<CellEditContext> {
  try {
    return (
      await apiClient.get<CellEditContext>(`/views/${viewId}/edit-context`)
    ).data;
  } catch (error) {
    throw new CellEditError(
      extractServiceErrorMessage(
        error,
        "Không thể mở chế độ sửa. Hãy kiểm tra kết nối Google và quyền truy cập.",
      ),
      axios.isAxiosError(error) ? error.response?.status : undefined,
    );
  }
}
export async function submitCellChanges(
  viewId: string,
  body: SubmitCellChanges,
): Promise<CellChangeStatus> {
  try {
    return (
      await apiClient.post<CellChangeStatus>(
        `/views/${viewId}/cell-changes`,
        body,
      )
    ).data;
  } catch (error) {
    throw new CellEditError(
      extractServiceErrorMessage(
        error,
        "Chưa xác nhận được lượt lưu. Nội dung của bạn vẫn được giữ để thử lại.",
      ),
      axios.isAxiosError(error) ? error.response?.status : undefined,
    );
  }
}
export async function getCellChangeStatus(
  viewId: string,
  batchId: string,
): Promise<CellChangeStatus> {
  try {
    return (
      await apiClient.get<CellChangeStatus>(
        `/views/${viewId}/cell-changes/${batchId}`,
      )
    ).data;
  } catch (error) {
    throw new CellEditError(
      extractServiceErrorMessage(error, "Chưa thể kiểm tra trạng thái lưu."),
      axios.isAxiosError(error) ? error.response?.status : undefined,
    );
  }
}
