"use client";
import useGoogleConnections from "@/src/hooks/owner/use-google-connections";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { disconnectGoogle } from "@/src/services/google-connection.service";
import useGoogleConnectionPopup from "@/src/hooks/owner/use-google-connection-popup";
import { SharedButton } from "@/src/components/share";
import ConfirmDialog from "@/src/components/common/confirm-dialog";
import useConfirmDialog from "@/src/hooks/use-confirm-dialog";

export default function GoogleConnectionsPanel() {
  const queryClient = useQueryClient();
  const query = useGoogleConnections();
  const search = useSearchParams();
  const confirmation = useConfirmDialog();
  const connect = useGoogleConnectionPopup();
  const disconnect = useMutation({
    mutationFn: disconnectGoogle,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["google-connections"] });
      await queryClient.invalidateQueries({ queryKey: ["views"] });
    },
  });
  const feedback = search.get("google");
  return (
    <section aria-label="Kết nối tài khoản Google">
      <details
        className="ui-panel p-5"
        open={
          feedback === "failed" ||
          feedback === "cancelled" ||
          feedback === "connected"
            ? true
            : undefined
        }
      >
        <summary className="cursor-pointer text-sm font-medium text-ink">
          Tài khoản Google
          {query.data?.items.length ? ` (${query.data.items.length})` : ""}
        </summary>
        <div className="mt-4">
          <SharedButton
            variant="outlined"
            disabled={!query.data?.configured || connect.isPending}
            onClick={() => void connect.connect()}
          >
            {connect.isPending ? "Đang kết nối…" : "Kết nối Google"}
          </SharedButton>
        </div>
        {feedback === "connected" ? (
          <p className="mt-4 text-sm text-accent" role="status">
            Đã kết nối Google.
          </p>
        ) : null}
        {feedback === "failed" || feedback === "cancelled" ? (
          <p className="ui-alert mt-4" role="alert">
            {feedback === "cancelled"
              ? "Đã hủy kết nối."
              : "Không thể kết nối Google. Hãy thử lại."}
          </p>
        ) : null}
        {query.isPending ? (
          <p className="ui-field-help" role="status">
            Đang tải tài khoản…
          </p>
        ) : query.isError ? (
          <p className="ui-field-help">
            {query.error.message}{" "}
            <button className="underline" onClick={() => void query.refetch()}>
              Thử lại
            </button>
          </p>
        ) : !query.data?.configured ? (
          <p className="ui-field-help">Kết nối Google chưa được thiết lập.</p>
        ) : null}
        {connect.error ? (
          <p className="ui-alert mt-4" role="alert">
            {connect.error}
          </p>
        ) : null}
        {query.data?.items.length ? (
          <ul className="ui-sharing-list mt-4">
            {query.data.items.map((account) => (
              <li key={account.id}>
                <div className="min-w-0">
                  <p className="font-medium text-ink [overflow-wrap:anywhere]">
                    {account.email}
                  </p>
                </div>
                <SharedButton
                  variant="outlined"
                  size="sm"
                  disabled={disconnect.isPending}
                  onClick={() =>
                    confirmation.requestConfirmation({
                      title: "Ngắt kết nối Google",
                      message: `Các nguồn dùng ${account.email} sẽ ngừng đồng bộ và không thể ghi thay đổi mới. Dữ liệu đã xuất bản không bị xóa.`,
                      confirmLabel: "Ngắt kết nối",
                      pendingLabel: "Đang ngắt…",
                      errorMessage: "Không thể ngắt kết nối.",
                      onConfirm: () => disconnect.mutateAsync(account.id),
                    })
                  }
                >
                  Ngắt kết nối
                </SharedButton>
              </li>
            ))}
          </ul>
        ) : null}
        {connect.isPending ? (
          <p className="ui-field-help" role="status">
            Đang chờ Google…{" "}
            <button
              type="button"
              className="underline"
              onClick={connect.cancel}
            >
              Hủy kết nối
            </button>
          </p>
        ) : null}
      </details>
      {confirmation.dialogProps ? (
        <ConfirmDialog {...confirmation.dialogProps} />
      ) : null}
    </section>
  );
}
