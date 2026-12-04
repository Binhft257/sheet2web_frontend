import { useId } from "react";
import { SharedButton } from "@/src/components/share";
import type { ViewSharingState } from "@/src/features/owner/views/hooks/use-view-sharing";

export default function ViewEditingConnection({
  sharing,
}: {
  sharing: ViewSharingState;
}) {
  const connection = sharing.editingConnection;
  const accountId = useId();
  const hasEditors = sharing.permissionsQuery.data?.some(
    (item) => item.role === "editor",
  );
  if (
    connection.ready ||
    (sharing.role !== "editor" && !hasEditors && !sharing.editingRequested)
  )
    return null;

  return (
    <div
      className="space-y-3 rounded-xl border border-line p-4"
      aria-label="Kết nối để chỉnh sửa"
    >
      <p className="font-medium text-ink">Kết nối Google để bật chỉnh sửa</p>
      <p className="ui-field-help">
        Dùng tài khoản có quyền sửa file Google Sheets.
      </p>
      {connection.loading ? (
        <p className="ui-field-help" role="status">
          Đang tải kết nối...
        </p>
      ) : connection.queryError ? (
        <SharedButton variant="secondary" onClick={connection.retry}>
          Thử lại
        </SharedButton>
      ) : !connection.configured ? (
        <p className="ui-field-help">Kết nối Google chưa được cấu hình.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {connection.accounts.length > 0 ? (
            <>
              <label className="sr-only" htmlFor={accountId}>
                Tài khoản Google để chỉnh sửa
              </label>
              <select
                id={accountId}
                className="ui-form-control min-w-0 basis-full sm:max-w-sm sm:basis-auto sm:flex-1"
                value={connection.accountId}
                onChange={(event) =>
                  connection.setAccountId(event.target.value)
                }
                disabled={sharing.addPermissionPending}
              >
                <option value="">Kết nối tài khoản khác</option>
                {connection.accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.email}
                  </option>
                ))}
              </select>
            </>
          ) : null}
          <SharedButton
            variant="secondary"
            disabled={sharing.addPermissionPending}
            onClick={async () => {
              if (await connection.ensureReady())
                sharing.notifyEditingConnected();
            }}
          >
            {connection.isPending
              ? "Đang kết nối..."
              : connection.accountId
                ? "Dùng tài khoản này"
                : "Kết nối Google"}
          </SharedButton>
          {connection.canCancel ? (
            <SharedButton variant="secondary" onClick={connection.cancel}>
              Hủy kết nối
            </SharedButton>
          ) : null}
        </div>
      )}
      {connection.error ? (
        <p className="text-sm text-danger" role="alert">
          {connection.error}
        </p>
      ) : null}
    </div>
  );
}
