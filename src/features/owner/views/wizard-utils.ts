import { appPath } from "@/src/lib/app-path";
import { getViewReturnPath } from "./view-navigation";
import { isWizardProgressId } from "./wizard-progress";
import type {
  WizardStep,
  SourceSummary,
  ViewDraftFormValues,
  ViewDraftFormErrors,
} from "@/src/features/owner/views/wizard-types";
import type {
  CreateViewBody,
  UpdateViewBody,
  ViewAccessMode,
  OwnerViewDetail,
} from "@/src/types/view";
import type {
  DataSourceSheet,
  PreviewDataSourceBody,
} from "@/src/types/data-source";

export function buildPreviewBody(
  values: ViewDraftFormValues,
): PreviewDataSourceBody {
  return {
    sourceSheetId: values.sourceSheetId,
    rangeA1Notation:
      values.selectionType === "range" ? values.rangeA1Notation.trim() : "",
    useFirstRowAsHeader: values.useFirstRowAsHeader,
  };
}

export function replaceWizardUrl(
  viewId: string | null,
  step: WizardStep,
  completed = false,
) {
  if (typeof window === "undefined") {
    return;
  }

  const params = new URLSearchParams();
  const current = new URLSearchParams(window.location.search);
  const returnTo = getViewReturnPath(current.get("returnTo"));
  const progressId = current.get("progressId");
  if (!completed && isWizardProgressId(progressId))
    params.set("progressId", progressId);
  if (returnTo) params.set("returnTo", returnTo);
  if (viewId) {
    params.set("viewId", viewId);
  }
  params.set("step", String(step));
  if (completed) params.set("completed", "1");

  window.history.replaceState(
    null,
    "",
    appPath(`/owner/views/new?${params.toString()}`),
  );
}

export function formatDate(dateTime: string | null | undefined) {
  if (!dateTime) {
    return "--";
  }

  const parsed = new Date(dateTime);
  if (Number.isNaN(parsed.getTime())) {
    return "--";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(parsed);
}

export function getSourceTypeLabel(sourceType: string) {
  return sourceType.trim().toLowerCase() === "google_sheet"
    ? "Google Sheet"
    : sourceType || "Google Sheet";
}

export function createSourceSummary(
  view: OwnerViewDetail,
): SourceSummary | null {
  if (!view.dataSource) {
    return null;
  }

  return {
    id: view.dataSource.id,
    googleConnectionId: view.dataSource.googleConnectionId,
    title: view.dataSource.title,
    sourceType: view.dataSource.sourceType ?? "google_sheet",
    sourceStatus: view.dataSource.sourceStatus ?? "active",
    spreadsheetId: view.dataSource.spreadsheetId ?? null,
    sheetCount: 0,
    lastSyncedStructureAt: view.dataSource.lastSyncedStructureAt ?? null,
    lastError: null,
    createdAt: view.createdAt,
    updatedAt: view.updatedAt,
  };
}

export function validateDraftForm(
  values: ViewDraftFormValues,
  selectedSheet?: Pick<DataSourceSheet, "isHidden">,
): ViewDraftFormErrors {
  const errors: ViewDraftFormErrors = {};

  if (!values.name.trim()) {
    errors.name = "Vui lòng nhập tên View.";
  }

  if (!values.sourceSheetId) {
    errors.sourceSheetId = "Vui lòng chọn sheet/tab.";
  } else if (selectedSheet?.isHidden) {
    errors.sourceSheetId =
      "Tab này đang bị ẩn. Hãy chọn tab khác hoặc bỏ ẩn trong Google Sheets.";
  }

  if (values.selectionType === "range" && !values.rangeA1Notation.trim()) {
    errors.rangeA1Notation = "Vui lòng nhập Range A1.";
  }

  return errors;
}

export function buildCreateViewBody(
  dataSourceId: string,
  values: ViewDraftFormValues,
  accessMode: ViewAccessMode,
): CreateViewBody {
  const body: CreateViewBody = {
    dataSourceId,
    sourceSheetId: values.sourceSheetId,
    name: values.name.trim(),
    selectionType: values.selectionType,
    rangeA1Notation:
      values.selectionType === "range" ? values.rangeA1Notation.trim() : "",
    accessMode,
    useFirstRowAsHeader: values.useFirstRowAsHeader,
    allowThemeSwitch: false,
    themeId: null,
    themeOverrideJson: {
      preset: values.themePreset,
    },
  };

  return body;
}

export function buildUpdateViewBody(
  values: ViewDraftFormValues,
  accessMode: ViewAccessMode,
  existing?: Pick<
    OwnerViewDetail,
    "themeOverrideJson" | "themeId" | "allowThemeSwitch"
  >,
): UpdateViewBody {
  const body: UpdateViewBody = {
    sourceSheetId: values.sourceSheetId,
    name: values.name.trim(),
    selectionType: values.selectionType,
    rangeA1Notation:
      values.selectionType === "range" ? values.rangeA1Notation.trim() : "",
    accessMode,
    useFirstRowAsHeader: values.useFirstRowAsHeader,
    allowThemeSwitch: existing?.allowThemeSwitch ?? false,
    themeId: existing?.themeId ?? null,
    themeOverrideJson: {
      ...existing?.themeOverrideJson,
      preset: values.themePreset,
    },
  };

  return body;
}
