import QueryFeedback from "@/src/components/common/query-feedback";
import { SharedButton } from "@/src/components/share";
import {
  formatDateTime,
  getErrorMessage,
  getPermissionUserEmail,
  getPermissionUserName,
} from "@/src/features/owner/views/view-utils";
import type { ViewSharingState } from "@/src/features/owner/views/hooks/use-view-sharing";
import ViewEditingConnection from "./view-editing-connection";

export default function ViewPermissionsPanel({
  sharing,
}: {
  sharing: ViewSharingState;
}) {
  const query = sharing.permissionsQuery;
  return (
    <div className="space-y-6">
      <form onSubmit={sharing.handleAddPermission}>
        <label className="ui-field-label" htmlFor="view-permission-email">
          Cấp quyền theo email
        </label>
        <div className="ui-permission-form flex-wrap">
          <input
            className="ui-form-control"
            id="view-permission-email"
            disabled={sharing.addPermissionPending}
            onChange={(event) => sharing.setEmail(event.target.value)}
            placeholder="user@example.com"
            type="email"
            value={sharing.email}
          />
          <select
            aria-label="Quyền truy cập được cấp"
            className="ui-form-control max-w-44"
            value={sharing.role}
            onChange={(event) =>
              sharing.setRole(event.target.value as "viewer" | "editor")
            }
            disabled={sharing.addPermissionPending}
          >
            <option value="viewer">Chỉ xem</option>
            <option value="editor">Được sửa</option>
          </select>
          <SharedButton
            disabled={
              sharing.addPermissionPending ||
              (sharing.role === "editor" &&
                (sharing.editingConnection.loading ||
                  sharing.editingConnection.queryError ||
                  !sharing.editingConnection.configured))
            }
            type="submit"
          >
            {sharing.addPermissionPending
              ? "Đang xử lý..."
              : sharing.role === "editor" && !sharing.editingConnection.ready
                ? "Kết nối và cấp quyền"
                : "Cấp quyền"}
          </SharedButton>
        </div>
      </form>
      <p className="ui-field-help">Người được mời cần đăng nhập đúng email.</p>
      <ViewEditingConnection sharing={sharing} />
      <section aria-label="Người được cấp quyền">
        <h3 className="ui-subsection-title">Người có quyền truy cập</h3>
        <QueryFeedback
          isLoading={query.isPending}
          errorMessage={
            query.isError
              ? getErrorMessage(
                  query.error,
                  "Không thể tải danh sách phân quyền.",
                )
              : null
          }
          onRetry={() => query.refetch()}
          emptyMessage={
            !query.data?.length ? "Chưa có user nào được cấp quyền." : undefined
          }
        >
          <ul className="ui-sharing-list">
            {query.data?.map((permission) => (
              <li key={permission.id}>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink [overflow-wrap:anywhere]">
                    {getPermissionUserName(permission)}
                  </p>
                  <p className="mt-1 text-muted [overflow-wrap:anywhere]">
                    {getPermissionUserEmail(permission)}
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    {permission.role === "editor" ? "Được sửa" : "Chỉ xem"} ·{" "}
                    {formatDateTime(permission.createdAt)}
                  </p>
                </div>
                <select
                  className="ui-form-control max-w-36"
                  aria-label={`Quyền của ${getPermissionUserEmail(permission)}`}
                  value={permission.role === "editor" ? "editor" : "viewer"}
                  disabled={
                    sharing.updatingPermissionId === permission.id ||
                    sharing.addPermissionPending ||
                    sharing.removePermissionPending
                  }
                  onChange={(event) =>
                    sharing.updatePermission(
                      permission.id,
                      event.target.value as "viewer" | "editor",
                    )
                  }
                >
                  <option value="viewer">Chỉ xem</option>
                  <option value="editor">Được sửa</option>
                </select>
                <SharedButton
                  className="ui-danger-subtle"
                  size="sm"
                  variant="danger"
                  disabled={
                    sharing.removePermissionPending ||
                    sharing.addPermissionPending
                  }
                  onClick={() => sharing.handleRemovePermission(permission.id)}
                >
                  Gỡ quyền
                </SharedButton>
              </li>
            ))}
          </ul>
        </QueryFeedback>
      </section>
    </div>
  );
}
