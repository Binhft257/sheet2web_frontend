"use client";

import type {
  CreateDataSourceBody,
  DataSource,
  UpdateDataSourceBody,
} from "@/src/types/data-source";
import type { ChangeEvent, FormEvent } from "react";
import { useRef, useState } from "react";
import GoogleConnectionPicker from "./google-connection-picker";
import Modal from "@/src/components/common/modal";
import { SharedButton } from "@/src/components/share";
import { z } from "zod";
import { getDataSourceUrl } from "@/src/features/owner/data-sources/data-source-utils";
import { DataSourceAccessError } from "@/src/services/data-source.service";
import useGoogleConnections from "@/src/hooks/owner/use-google-connections";
import useGoogleConnectionPopup from "@/src/hooks/owner/use-google-connection-popup";

type UpsertDataSourceModalMode = "create" | "edit";

type UpsertDataSourceModalProps = {
  open: boolean;
  mode: UpsertDataSourceModalMode;
  dataSource?: DataSource | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (
    values: CreateDataSourceBody | UpdateDataSourceBody,
  ) => Promise<void>;
};

const formSchema = z.object({
  title: z.string(),
  sourceUrl: z.string().trim().min(1, "Vui lòng nhập Google Sheet URL"),
});

type FormValues = z.infer<typeof formSchema>;
type FormField = keyof FormValues;
type FormErrors = Partial<Record<FormField, string>>;

const initialValues: FormValues = {
  title: "",
  sourceUrl: "",
};

function mapErrors(error: z.ZodError<FormValues>): FormErrors {
  const nextErrors: FormErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if ((field === "title" || field === "sourceUrl") && !nextErrors[field]) {
      nextErrors[field] = issue.message;
    }
  }

  return nextErrors;
}

function isValidHttpUrl(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default function UpsertDataSourceModal({
  open,
  mode,
  dataSource = null,
  isSubmitting = false,
  onClose,
  onSubmit,
}: UpsertDataSourceModalProps) {
  const [values, setValues] = useState<FormValues>({
    title: mode === "edit" ? (dataSource?.title ?? "") : initialValues.title,
    sourceUrl:
      mode === "edit" ? getDataSourceUrl(dataSource) : initialValues.sourceUrl,
  });
  const [googleConnectionId, setGoogleConnectionId] = useState(
    dataSource?.googleConnectionId ?? "",
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [needsAccess, setNeedsAccess] = useState(false);
  const [showAccounts, setShowAccounts] = useState(
    Boolean(dataSource?.googleConnectionId),
  );
  const connections = useGoogleConnections();
  const google = useGoogleConnectionPopup();
  const submitting = useRef(false);
  const sourceUrlRef = useRef<HTMLInputElement>(null);

  if (!open) {
    return null;
  }

  function handleClose() {
    if (isSubmitting) {
      return;
    }

    setErrors({});
    setSubmitError(null);
    google.cancel();
    onClose();
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const field = event.target.name as FormField;
    if (field !== "title" && field !== "sourceUrl") {
      return;
    }

    setValues((previous) => ({
      ...previous,
      [field]: event.target.value,
    }));
    setSubmitError(null);
    if (field === "sourceUrl") {
      setNeedsAccess(false);
      if (mode === "create") {
        setGoogleConnectionId("");
        setShowAccounts(false);
      }
    }

    setErrors((previous) => {
      if (!previous[field]) {
        return previous;
      }

      const nextErrors = { ...previous };
      delete nextErrors[field];
      return nextErrors;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || isSubmitting || google.isPending) return;
    if (needsAccess && !googleConnectionId) {
      await connectGoogle(true);
      return;
    }
    await saveSource(googleConnectionId);
  }

  async function connectGoogle(resume: boolean) {
    const id = await google.connect();
    if (!id) return;
    setGoogleConnectionId(id);
    setShowAccounts(true);
    setSubmitError(null);
    if (resume) await saveSource(id);
  }

  async function saveSource(connectionId: string) {
    if (submitting.current) return;

    const result = formSchema.safeParse(values);
    if (!result.success) {
      setErrors(mapErrors(result.error));
      setSubmitError(null);
      sourceUrlRef.current?.focus();
      return;
    }

    const normalizedSourceUrl = result.data.sourceUrl.trim();
    if (!isValidHttpUrl(normalizedSourceUrl)) {
      setErrors({ sourceUrl: "Google Sheet URL không hợp lệ" });
      setSubmitError(null);
      sourceUrlRef.current?.focus();
      return;
    }

    const normalizedTitle = result.data.title.trim();

    setErrors({});
    setSubmitError(null);

    submitting.current = true;
    try {
      await onSubmit({
        sourceUrl: normalizedSourceUrl,
        ...(connectionId || dataSource?.googleConnectionId
          ? { googleConnectionId: connectionId || null }
          : {}),
        title: normalizedTitle || undefined,
      });
      onClose();
    } catch (error) {
      if (error instanceof DataSourceAccessError) {
        setNeedsAccess(true);
        setShowAccounts(true);
        if (!connectionId && connections.data?.items.length === 1) {
          setGoogleConnectionId(connections.data.items[0].id);
        }
        setSubmitError(
          connectionId
            ? "Tài khoản này chưa truy cập được bảng tính. Kiểm tra liên kết hoặc dùng tài khoản khác."
            : "Cần quyền truy cập. Chọn tài khoản Google có quyền xem bảng tính.",
        );
        return;
      }
      setSubmitError(
        error instanceof Error && error.message.trim()
          ? error.message
          : mode === "create"
            ? "Không thể thêm nguồn dữ liệu."
            : "Không thể cập nhật nguồn dữ liệu.",
      );
    } finally {
      submitting.current = false;
    }
  }

  const isEditMode = mode === "edit";
  const titleText = isEditMode ? "Sửa nguồn dữ liệu" : "Thêm nguồn dữ liệu mới";
  const submitText =
    needsAccess && !googleConnectionId
      ? "Kết nối Google và tiếp tục"
      : isEditMode
        ? "Cập nhật"
        : "Thêm nguồn";
  const loadingText = isEditMode ? "Đang cập nhật..." : "Đang kết nối...";

  return (
    <Modal
      open={open}
      title={titleText}
      busy={isSubmitting}
      onClose={handleClose}
    >
      <form
        className="ui-modal-form"
        method="post"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="ui-modal-body space-y-5">
          {submitError ? (
            <p className="ui-alert" role="alert">
              {submitError}
            </p>
          ) : null}
          <div>
            <label className="ui-field-label" htmlFor="data-source-url">
              Liên kết Google Sheets
            </label>
            <input
              ref={sourceUrlRef}
              aria-describedby={
                errors.sourceUrl ? "data-source-url-error" : undefined
              }
              aria-invalid={Boolean(errors.sourceUrl)}
              className="ui-form-control"
              disabled={isSubmitting || google.isPending}
              id="data-source-url"
              name="sourceUrl"
              onChange={handleChange}
              placeholder="https://docs.google.com/spreadsheets/…"
              type="url"
              value={values.sourceUrl}
            />
            {errors.sourceUrl ? (
              <p
                className="ui-field-error"
                id="data-source-url-error"
                role="alert"
              >
                {errors.sourceUrl}
              </p>
            ) : null}
          </div>
          <div>
            <label className="ui-field-label" htmlFor="data-source-title">
              Tên nguồn{" "}
              <span className="font-normal text-muted">(không bắt buộc)</span>
            </label>
            <input
              className="ui-form-control"
              disabled={isSubmitting || google.isPending}
              id="data-source-title"
              name="title"
              onChange={handleChange}
              placeholder="Ví dụ: Danh mục sản phẩm"
              type="text"
              value={values.title}
            />
          </div>
          {showAccounts ? (
            <GoogleConnectionPicker
              value={googleConnectionId}
              onChange={(id) => {
                setGoogleConnectionId(id);
                setSubmitError(null);
              }}
              onConnect={() => void connectGoogle(needsAccess)}
              disabled={isSubmitting || google.isPending}
              required={needsAccess}
            />
          ) : isEditMode ? (
            <button
              type="button"
              className="text-sm text-accent underline underline-offset-4"
              onClick={() => setShowAccounts(true)}
            >
              Kết nối Google để cho phép chỉnh sửa
            </button>
          ) : null}
          {google.isPending ? (
            <p className="ui-field-help" role="status">
              Đang chờ Google…{" "}
              <button
                type="button"
                className="underline"
                onClick={google.cancel}
              >
                Hủy kết nối
              </button>
            </p>
          ) : google.error ? (
            <p className="ui-alert" role="alert">
              {google.error}
            </p>
          ) : null}
        </div>
        <div className="ui-modal-footer">
          <SharedButton
            variant="outlined"
            disabled={isSubmitting}
            onClick={handleClose}
          >
            Hủy
          </SharedButton>
          <SharedButton
            disabled={isSubmitting || google.isPending}
            type="submit"
          >
            {isSubmitting ? loadingText : submitText}
          </SharedButton>
        </div>
      </form>
    </Modal>
  );
}
