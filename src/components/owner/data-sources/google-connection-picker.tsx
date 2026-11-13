"use client";

import useGoogleConnections from "@/src/hooks/owner/use-google-connections";
import { SharedButton } from "@/src/components/share";

export default function GoogleConnectionPicker({
  value,
  onChange,
  onConnect,
  disabled,
  required = false,
}: {
  value: string;
  onChange: (id: string) => void;
  onConnect: () => void;
  disabled?: boolean;
  required?: boolean;
}) {
  const query = useGoogleConnections();
  const accounts = query.data?.items ?? [];
  return (
    <div className="space-y-3">
      {accounts.length || value ? (
        <div>
          <label className="ui-field-label" htmlFor="source-google-account">
            Tài khoản Google
          </label>
          <select
            id="source-google-account"
            className="ui-form-control"
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value="">
              {required
                ? "Chọn tài khoản có quyền truy cập"
                : "Không dùng tài khoản Google"}
            </option>
            {value && !accounts.some((account) => account.id === value) ? (
              <option value={value} disabled>
                {query.isPending
                  ? "Đang tải tài khoản…"
                  : "Kết nối không còn khả dụng"}
              </option>
            ) : null}
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.email}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {query.isError ? (
        <p className="ui-field-error" role="alert">
          {query.error.message}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => void query.refetch()}
          >
            Thử lại
          </button>
        </p>
      ) : query.isPending ? (
        <p className="ui-field-help" role="status">
          Đang tải tài khoản…
        </p>
      ) : query.data?.configured === false ? (
        <p className="ui-field-error">Kết nối Google chưa được thiết lập.</p>
      ) : null}
      {!required || accounts.length ? (
        <SharedButton
          variant="outlined"
          disabled={disabled || !query.data?.configured}
          onClick={onConnect}
        >
          {accounts.length ? "Dùng tài khoản khác" : "Kết nối Google"}
        </SharedButton>
      ) : null}
    </div>
  );
}
