"use client";

/* eslint-disable react-hooks/set-state-in-effect -- Preserve existing draft hydration and initial sheet selection. */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateDataSource,
  useDataSourceSheets,
  useDataSources,
  usePreviewDataSource,
} from "@/src/hooks/owner/use-data-sources";
import {
  useCreateView,
  usePublishView,
  useUpdatePublishedView,
  useUpdateView,
  useView,
} from "@/src/hooks/owner/use-views";
import type {
  DataSource,
  DataSourcePreview,
  CreateDataSourceBody,
} from "@/src/types/data-source";
import type { ViewAccessMode } from "@/src/types/view";
import type { ReloadMode } from "@/src/components/viewer/shared-view-render";
import type {
  WizardStep,
  CreateViewWizardProps,
  SourceSummary,
  ViewDraftFormValues,
  ViewDraftFormErrors,
  ViewPublication,
} from "@/src/features/owner/views/wizard-types";
import type { ViewToast } from "@/src/features/owner/views/types";
import {
  DEFAULT_FORM_VALUES,
  DATA_SOURCES_LIMIT,
  MIN_PREVIEW_REFRESH_INTERVAL_SECONDS,
} from "@/src/features/owner/views/wizard-constants";
import {
  getErrorMessage,
  getThemePreset,
} from "@/src/features/owner/views/view-utils";
import {
  replaceWizardUrl,
  createSourceSummary,
  validateDraftForm,
  buildCreateViewBody,
  buildUpdateViewBody,
  buildPreviewBody,
} from "@/src/features/owner/views/wizard-utils";
import { appPath, replaceAppPath } from "@/src/lib/app-path";
import { viewDetailPath } from "@/src/features/owner/views/view-navigation";
import usePreviewRefresh from "@/src/features/owner/views/hooks/use-preview-refresh";
import useWizardProgress from "./use-wizard-progress";

type PreviewState = {
  configuration: string;
  data: DataSourcePreview | null;
  error: string | null;
  pending: boolean;
};

export default function useViewWizard({
  initialStep = 1,
  initialViewId = null,
  initialCompleted = false,
  returnTo,
}: CreateViewWizardProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const progress = useWizardProgress(initialViewId, !initialCompleted);
  const [isWizardReady, setIsWizardReady] = useState(false);
  const publishLock = useRef(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [completedPublication, setCompletedPublication] =
    useState<ViewPublication | null>(null);
  const [isEditingExistingView, setIsEditingExistingView] = useState(
    Boolean(initialViewId),
  );
  const [currentStep, setCurrentStep] = useState<WizardStep>(initialStep);
  const [viewId, setViewId] = useState<string | null>(initialViewId);
  const [selectedDataSourceId, setSelectedDataSourceId] = useState("");
  const [hydratedSource, setHydratedSource] = useState<SourceSummary | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [formValues, setFormValues] =
    useState<ViewDraftFormValues>(DEFAULT_FORM_VALUES);
  const [formErrors, setFormErrors] = useState<ViewDraftFormErrors>({});
  const [accessMode, setAccessMode] = useState<ViewAccessMode>("public");
  const [previewState, setPreviewState] = useState<PreviewState | null>(null);
  const previewRequestId = useRef(0);
  const [previewReloadMode, setPreviewReloadMode] =
    useState<ReloadMode>("manual");
  const [previewIntervalSeconds, setPreviewIntervalSeconds] = useState(
    MIN_PREVIEW_REFRESH_INTERVAL_SECONDS,
  );
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<ViewToast | null>(null);
  const [hydratedViewId, setHydratedViewId] = useState<string | null>(null);

  const dataSourcesQuery = useDataSources({
    page: 1,
    limit: DATA_SOURCES_LIMIT,
    search,
  });
  const sheetsQuery = useDataSourceSheets(selectedDataSourceId || null);
  const viewQuery = useView(viewId);
  const { mutateAsync: previewDataSource } = usePreviewDataSource(
    selectedDataSourceId || null,
  );
  const createDataSourceMutation = useCreateDataSource();
  const createViewMutation = useCreateView();
  const updateViewMutation = useUpdateView();
  const updatePublishedViewMutation = useUpdatePublishedView();
  const publishViewMutation = usePublishView();

  const dataSources = dataSourcesQuery.data?.items ?? [];
  const selectedDataSource =
    dataSources.find((item) => item.id === selectedDataSourceId) ??
    hydratedSource;
  const sheets = useMemo(() => sheetsQuery.data ?? [], [sheetsQuery.data]);
  const selectedSheet = sheets.find(
    (sheet) => sheet.id === formValues.sourceSheetId,
  );
  const selectedSheetName =
    selectedSheet?.sheetName ?? viewQuery.data?.sourceSheet?.sheetName ?? "";
  const isSelectedSheetHidden = Boolean(selectedSheet?.isHidden);
  const previewConfiguration = JSON.stringify([
    selectedDataSourceId,
    buildPreviewBody(formValues),
  ]);
  const currentPreview =
    previewState?.configuration === previewConfiguration &&
    !isSelectedSheetHidden
      ? previewState
      : null;
  const preview = currentPreview?.data ?? null;
  const previewError = currentPreview?.error ?? null;
  const isPreviewing = currentPreview?.pending ?? false;

  useEffect(() => {
    previewRequestId.current += 1;
    return () => {
      previewRequestId.current += 1;
    };
  }, [previewConfiguration, isSelectedSheetHidden]);
  const isDraftSaving =
    createViewMutation.isPending ||
    updateViewMutation.isPending ||
    updatePublishedViewMutation.isPending;
  const sourceLocked = Boolean(viewId);
  const isEditingPublishedView =
    viewQuery.data?.status === "published" ||
    Boolean(publishedSlug || publishedUrl);
  const publication: ViewPublication | null =
    completedPublication ??
    (initialCompleted && viewQuery.data?.status === "published"
      ? {
          viewId: viewQuery.data.id,
          slug: viewQuery.data.slug,
          name: viewQuery.data.name,
          url: appPath(`/v/${viewQuery.data.slug}`),
          accessMode: viewQuery.data.accessMode,
        }
      : null);
  const hasPublication = Boolean(publication);

  useEffect(() => {
    if (!progress.isReady || isWizardReady) return;
    const stored = progress.snapshot;
    if (stored) {
      setSelectedDataSourceId(stored.selectedDataSourceId);
      setHydratedSource(stored.source);
      setFormValues(stored.formValues);
      setAccessMode(stored.accessMode);
      setPreviewReloadMode(stored.previewReloadMode);
      setPreviewIntervalSeconds(stored.previewIntervalSeconds);
      setHydratedViewId(stored.viewId);
      setIsEditingExistingView(stored.isEditingExistingView);
    }
    if (!initialViewId && initialStep > 1 && !stored?.selectedDataSourceId) {
      setCurrentStep(1);
      replaceWizardUrl(null, 1);
      setToastMessage({
        type: "error",
        message:
          "Không còn cấu hình trong phiên này. Vui lòng chọn nguồn dữ liệu để tiếp tục.",
      });
    }
    setIsWizardReady(true);
  }, [
    progress.isReady,
    progress.snapshot,
    isWizardReady,
    initialStep,
    initialViewId,
  ]);

  useEffect(() => {
    const view = viewQuery.data;
    if (!isWizardReady || !view) return;
    setPublishedSlug(view.status === "published" ? view.slug : null);
    setPublishedUrl(
      view.status === "published" ? appPath(`/v/${view.slug}`) : null,
    );
    if (hydratedViewId === view.id) {
      return;
    }

    setHydratedViewId(view.id);
    setSelectedDataSourceId(view.dataSourceId);
    setHydratedSource(createSourceSummary(view));
    setFormValues({
      name: view.name,
      sourceSheetId: view.sourceSheetId,
      selectionType: view.selectionType,
      rangeA1Notation: view.rangeA1Notation ?? "",
      useFirstRowAsHeader: view.useFirstRowAsHeader,
      themePreset: getThemePreset(view.themeOverrideJson),
    });
    setAccessMode(view.accessMode === "private" ? "private" : "public");
  }, [isWizardReady, hydratedViewId, viewQuery.data]);

  const saveProgress = progress.save;
  useEffect(() => {
    if (
      !isWizardReady ||
      hasPublication ||
      (viewId && hydratedViewId !== viewId)
    )
      return;
    saveProgress({
      version: 1,
      viewId,
      isEditingExistingView,
      selectedDataSourceId,
      source: selectedDataSource,
      formValues,
      accessMode,
      previewReloadMode,
      previewIntervalSeconds,
    });
  }, [
    isWizardReady,
    hasPublication,
    viewId,
    hydratedViewId,
    isEditingExistingView,
    selectedDataSourceId,
    selectedDataSource,
    formValues,
    accessMode,
    previewReloadMode,
    previewIntervalSeconds,
    saveProgress,
  ]);

  useEffect(() => {
    if (!isWizardReady || !sheets.length || formValues.sourceSheetId) {
      return;
    }

    const firstVisibleSheet = sheets.find((sheet) => !sheet.isHidden);
    if (!firstVisibleSheet) {
      return;
    }

    setFormValues((previous) => ({
      ...previous,
      sourceSheetId: firstVisibleSheet.id,
    }));
  }, [isWizardReady, formValues.sourceSheetId, sheets]);

  const viewUrlLabel = useMemo(() => {
    if (publishedUrl) {
      return publishedUrl;
    }

    if (publishedSlug) {
      return appPath(`/v/${publishedSlug}`);
    }

    return "Sẽ có sau khi xuất bản";
  }, [publishedSlug, publishedUrl]);

  function showToast(type: ViewToast["type"], message: string) {
    setToastMessage({ type, message });
  }

  async function publishExistingView(id: string) {
    const body = buildUpdateViewBody(formValues, accessMode, viewQuery.data);
    if (isEditingPublishedView) {
      const saved = await updatePublishedViewMutation.mutateAsync({ id, body });
      // Updated backends publish configuration and snapshot atomically. Keep
      // compatibility with an older server until both applications are upgraded.
      if (saved.publication) return saved.publication;
    } else {
      await updateViewMutation.mutateAsync({ id, body });
    }
    return publishViewMutation.mutateAsync(id);
  }

  function goToStep(step: WizardStep) {
    setCurrentStep(step);
    replaceWizardUrl(viewId, step);
  }

  function handleSearchChange(event: ChangeEvent<HTMLInputElement>) {
    setSearch(event.target.value);
  }

  function handleSelectSource(source: DataSource) {
    if (sourceLocked && source.id !== selectedDataSourceId) {
      return;
    }

    if (!isEditingExistingView && source.id !== selectedDataSourceId)
      setAccessMode(source.googleConnectionId ? "private" : "public");
    setSelectedDataSourceId(source.id);
    setHydratedSource(source);
    previewRequestId.current += 1;
    setPreviewState(null);
    setFormValues((previous) => ({
      ...previous,
      name: previous.name.trim() ? previous.name : source.title,
      sourceSheetId:
        source.id === selectedDataSourceId ? previous.sourceSheetId : "",
    }));
  }

  async function handleCreateDataSource(values: CreateDataSourceBody) {
    const createdSource = await createDataSourceMutation.mutateAsync(values);
    if (!isEditingExistingView)
      setAccessMode(createdSource.googleConnectionId ? "private" : "public");
    setSelectedDataSourceId(createdSource.id);
    setHydratedSource(createdSource);
    setFormValues((previous) => ({
      ...previous,
      name: previous.name.trim() ? previous.name : createdSource.title,
      sourceSheetId: "",
    }));
    previewRequestId.current += 1;
    setPreviewState(null);
    showToast("success", "Thêm nguồn dữ liệu thành công.");
    await queryClient.invalidateQueries({ queryKey: ["data-sources"] });
  }

  function handleNextFromSource() {
    if (!selectedDataSourceId) {
      showToast("error", "Vui lòng chọn nguồn dữ liệu.");
      return;
    }

    goToStep(2);
  }

  const handlePreview = useCallback(async () => {
    if (!selectedDataSourceId) {
      setToastMessage({
        type: "error",
        message: "Vui lòng chọn nguồn dữ liệu.",
      });
      setCurrentStep(1);
      replaceWizardUrl(viewId, 1);
      return;
    }

    const errors = validateDraftForm(formValues, selectedSheet);
    const previewErrors: ViewDraftFormErrors = {};
    if (errors.sourceSheetId) {
      previewErrors.sourceSheetId = errors.sourceSheetId;
    }
    if (errors.rangeA1Notation) {
      previewErrors.rangeA1Notation = errors.rangeA1Notation;
    }

    if (Object.keys(previewErrors).length > 0) {
      setFormErrors((previous) => ({
        ...previous,
        ...previewErrors,
      }));
      setToastMessage({
        type: "error",
        message: "Vui lòng kiểm tra cấu hình xem trước.",
      });
      return;
    }

    const requestId = ++previewRequestId.current;
    setPreviewState((previous) => ({
      configuration: previewConfiguration,
      data:
        previous?.configuration === previewConfiguration ? previous.data : null,
      error: null,
      pending: true,
    }));

    try {
      const result = await previewDataSource(buildPreviewBody(formValues));
      if (requestId !== previewRequestId.current) return;
      setPreviewState({
        configuration: previewConfiguration,
        data: result,
        error: null,
        pending: false,
      });
    } catch (error) {
      if (requestId !== previewRequestId.current) return;
      const message = getErrorMessage(error, "Không thể tải bản xem trước.");
      setPreviewState({
        configuration: previewConfiguration,
        data: null,
        error: message,
        pending: false,
      });
      setToastMessage({ type: "error", message });
    }
  }, [
    formValues,
    previewDataSource,
    selectedDataSourceId,
    selectedSheet,
    previewConfiguration,
    viewId,
  ]);

  const previewRemainingSeconds = usePreviewRefresh({
    currentStep: isWizardReady ? currentStep : 1,
    previewReloadMode,
    previewIntervalSeconds,
    handlePreview,
  });

  function handleContinueFromConfig() {
    if (!selectedDataSourceId) {
      showToast("error", "Vui lòng chọn nguồn dữ liệu.");
      goToStep(1);
      return;
    }

    const errors = validateDraftForm(formValues, selectedSheet);
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      showToast("error", "Vui lòng kiểm tra lại cấu hình view.");
      return;
    }

    setCurrentStep(3);
    replaceWizardUrl(viewId, 3);
  }

  async function saveDraft(goNext: boolean) {
    if (isEditingPublishedView || publishLock.current) return null;

    if (!selectedDataSourceId) {
      showToast("error", "Vui lòng chọn nguồn dữ liệu.");
      goToStep(1);
      return null;
    }

    const errors = validateDraftForm(formValues, selectedSheet);
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      showToast("error", "Vui lòng kiểm tra lại cấu hình view.");
      return null;
    }

    try {
      const savedView = viewId
        ? await updateViewMutation.mutateAsync({
            id: viewId,
            body: buildUpdateViewBody(formValues, accessMode, viewQuery.data),
          })
        : await createViewMutation.mutateAsync(
            buildCreateViewBody(selectedDataSourceId, formValues, accessMode),
          );

      setViewId(savedView.id);
      setHydratedSource(createSourceSummary(savedView) ?? selectedDataSource);
      setHydratedViewId(savedView.id);
      showToast(
        "success",
        viewId ? "Lưu nháp thành công." : "Tạo bản nháp view thành công.",
      );
      await queryClient.invalidateQueries({ queryKey: ["views"] });

      if (goNext) {
        setCurrentStep(3);
        replaceWizardUrl(savedView.id, 3);
      } else {
        replaceWizardUrl(savedView.id, currentStep);
      }

      return savedView;
    } catch (error) {
      showToast("error", getErrorMessage(error, "Không thể lưu nháp view."));
      return null;
    }
  }

  async function handlePublish() {
    if (publishLock.current || isDraftSaving || publication) return;

    publishLock.current = true;
    setIsPublishing(true);
    let activeViewId = viewId;
    let didComplete = false;

    try {
      const errors = validateDraftForm(formValues, selectedSheet);
      setFormErrors(errors);
      if (Object.keys(errors).length > 0) {
        showToast("error", "Vui lòng kiểm tra lại cấu hình view.");
        goToStep(2);
        return;
      }
      if (!activeViewId) {
        if (!selectedDataSourceId) {
          showToast("error", "Vui lòng chọn nguồn dữ liệu.");
          goToStep(1);
          return;
        }

        const savedView = await createViewMutation.mutateAsync(
          buildCreateViewBody(selectedDataSourceId, formValues, accessMode),
        );
        activeViewId = savedView.id;
        setViewId(savedView.id);
        setHydratedSource(createSourceSummary(savedView) ?? selectedDataSource);
        setHydratedViewId(savedView.id);
        replaceWizardUrl(savedView.id, 3);
      }

      if (!activeViewId) {
        return;
      }

      const publishResult = viewId
        ? await publishExistingView(activeViewId)
        : await publishViewMutation.mutateAsync(activeViewId);
      setPublishedUrl(appPath(publishResult.url));
      setPublishedSlug(publishResult.slug);
      await queryClient.invalidateQueries({ queryKey: ["views"] });
      if (isEditingExistingView) {
        progress.clear();
        replaceAppPath(router, viewDetailPath(activeViewId, returnTo, true));
      } else {
        setCompletedPublication({
          viewId: activeViewId,
          slug: publishResult.slug,
          name: formValues.name.trim(),
          url: appPath(publishResult.url),
          accessMode,
        });
        setToastMessage(null);
        progress.clear();
        replaceWizardUrl(activeViewId, 3, true);
      }
      didComplete = true;
    } catch (error) {
      showToast("error", getErrorMessage(error, "Không thể xuất bản view."));
    } finally {
      if (!didComplete) publishLock.current = false;
      if (!didComplete || !isEditingExistingView) setIsPublishing(false);
    }
  }

  async function handleCopyLink() {
    const url =
      publishedUrl ?? (publishedSlug ? appPath(`/v/${publishedSlug}`) : null);
    if (!url) {
      return;
    }

    const absoluteUrl =
      typeof window === "undefined"
        ? url
        : new URL(url, window.location.origin).toString();

    try {
      await navigator.clipboard.writeText(absoluteUrl);
      showToast("success", "Đã sao chép link truy cập.");
    } catch {
      showToast("error", "Không thể sao chép link. Vui lòng thử lại.");
    }
  }

  function handleOpenView() {
    const url =
      publishedUrl ?? (publishedSlug ? appPath(`/v/${publishedSlug}`) : null);
    if (!url || typeof window === "undefined") {
      return;
    }

    window.open(url, "_blank", "noopener,noreferrer");
  }

  return {
    currentStep,
    viewId,
    dataSources,
    selectedDataSourceId,
    selectedDataSource,
    sourceLocked,
    search,
    isSourcesLoading: dataSourcesQuery.isPending,
    sourcesError: dataSourcesQuery.isError
      ? getErrorMessage(
          dataSourcesQuery.error,
          "Không thể tải danh sách nguồn dữ liệu.",
        )
      : null,
    retrySources: () => dataSourcesQuery.refetch(),
    isHydrating: !isWizardReady || (viewQuery.isPending && Boolean(viewId)),
    hydrationError:
      viewQuery.isError && viewId
        ? getErrorMessage(viewQuery.error, "Không thể tải bản nháp view.")
        : null,
    retryView: () => viewQuery.refetch(),
    sheets,
    selectedSheetName,
    isSelectedSheetHidden,
    isLoadingSheets: sheetsQuery.isLoading,
    sheetsError: sheetsQuery.isError
      ? getErrorMessage(sheetsQuery.error, "Không thể tải danh sách sheet.")
      : null,
    retrySheets: () => sheetsQuery.refetch(),
    formValues,
    formErrors,
    changeForm: (values: ViewDraftFormValues) => {
      setFormValues(values);
      setFormErrors({});
    },
    accessMode,
    setAccessMode,
    preview,
    previewError,
    isPreviewing,
    previewReloadMode,
    setPreviewReloadMode,
    previewIntervalSeconds,
    previewRemainingSeconds,
    changePreviewInterval: (seconds: number) =>
      setPreviewIntervalSeconds(
        Math.max(
          MIN_PREVIEW_REFRESH_INTERVAL_SECONDS,
          Number(seconds) || MIN_PREVIEW_REFRESH_INTERVAL_SECONDS,
        ),
      ),
    isDraftSaving,
    isEditingPublishedView,
    isEditingExistingView,
    publication,
    isPublishPending: isPublishing,
    isPublishDisabled:
      isPublishing ||
      hasPublication ||
      createViewMutation.isPending ||
      publishViewMutation.isPending ||
      updateViewMutation.isPending ||
      updatePublishedViewMutation.isPending,
    hasPublishedLink: Boolean(publishedUrl || publishedSlug),
    viewUrlLabel,
    toastMessage,
    showToast,
    clearProgress: progress.clear,
    dismissToast: () => setToastMessage(null),
    addModalOpen,
    openAddModal: () => setAddModalOpen(true),
    closeAddModal: () => setAddModalOpen(false),
    isCreatingSource: createDataSourceMutation.isPending,
    handleSelectSource,
    handleSearchChange,
    handleCreateDataSource,
    handleNextFromSource,
    handlePreview,
    handleContinueFromConfig,
    saveDraft,
    handlePublish,
    handleCopyLink,
    handleOpenView,
    goToStep,
  };
}
export type ViewWizardState = ReturnType<typeof useViewWizard>;
