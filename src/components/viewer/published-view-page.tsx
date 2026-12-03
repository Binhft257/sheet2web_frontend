"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import { useSession } from "next-auth/react";
import EditableViewGrid from "./editable-view-grid";
import ViewShareDialog from "./view-share-dialog";
import ViewerShell from "@/src/components/layouts/viewer-shell";
import SharedViewRender, {
  type ReloadMode,
} from "@/src/components/viewer/shared-view-render";
import { usePublishedView } from "@/src/hooks/viewer/use-published-view";
import { ViewBySlugError } from "@/src/services/view.service";
import type { ThemePreset } from "@/src/types/view";
import { getThemePreset } from "@/src/lib/view-themes";
import { readLocalStorage, writeLocalStorage } from "@/src/lib/browser-storage";
import AppLink from "@/src/components/app-link";
import { ShareIcon, WarningIcon } from "@/src/components/common/icons";
import { SharedButton } from "@/src/components/share";
import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./published-view.module.css";
import type { ViewPresentation } from "@/src/lib/view-presentation";
import { VIEW_REFRESH_SECONDS } from "@/src/lib/view-presentation";
import { usePageVisibility } from "@/src/hooks/viewer/use-page-visibility";
import { useSnapshotPolling } from "@/src/hooks/viewer/use-snapshot-polling";
import { useViewPresence } from "@/src/hooks/viewer/use-view-presence";

type PublishedViewPageProps = {
  slug: string;
  shareToken?: string;
  presentation?: ViewPresentation;
  embed?: boolean;
  autoSize?: boolean;
};

const MIN_REFRESH_INTERVAL_SECONDS = 10;
const DEFAULT_INTERVAL_SECONDS = 10;
const INTERVAL_OPTIONS_SECONDS = [10, 30, 60, 120];

function getErrorStatus(error: unknown) {
  if (error instanceof ViewBySlugError) {
    return error.status;
  }

  return undefined;
}

function isRecoverableError(status: number | undefined) {
  return (
    status === undefined ||
    status === 408 ||
    status === 429 ||
    (status >= 500 && status < 600)
  );
}

function formatDateTime(dateTime: string | null | undefined) {
  if (!dateTime) {
    return "--";
  }

  const parsed = new Date(dateTime);
  if (Number.isNaN(parsed.getTime())) {
    return "--";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(parsed);
}

function LoadingState({
  compact = false,
  embed = false,
  autoSize = false,
}: {
  compact?: boolean;
  embed?: boolean;
  autoSize?: boolean;
}) {
  return (
    <ViewerShell compact={compact} embed={embed} autoSize={autoSize}>
      <div
        className={styles.view}
        role="status"
        data-embed-state
        aria-label="Đang tải view"
        aria-busy="true"
      >
        <div className={styles.loadingHeader} aria-hidden="true">
          <span className={`ui-skeleton ${styles.loadingTitle}`} />
          <span className={`ui-skeleton ${styles.loadingInfo}`} />
        </div>
        <div className={styles.loadingTable} aria-hidden="true">
          {Array.from({ length: 8 }).map((_, rowIndex) => (
            <div
              className={styles.loadingRow}
              key={`viewer-loading-${rowIndex}`}
            >
              {Array.from({ length: 4 }).map((__, cellIndex) => (
                <div
                  className="ui-skeleton h-5"
                  key={`viewer-loading-${rowIndex}-${cellIndex}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </ViewerShell>
  );
}

function ErrorState({
  status,
  isRetrying,
  onRetry,
  compact = false,
  embed = false,
  autoSize = false,
}: {
  status?: number;
  isRetrying: boolean;
  onRetry?: () => void;
  compact?: boolean;
  embed?: boolean;
  autoSize?: boolean;
}) {
  const title =
    status === 401 || status === 403
      ? "Bạn không có quyền xem view này"
      : status === 404
        ? "View không tồn tại hoặc chưa được xuất bản"
        : status === 409
          ? "Trang cần được cập nhật dữ liệu"
          : "Không thể tải view. Vui lòng thử lại sau.";

  return (
    <ViewerShell compact={compact} embed={embed} autoSize={autoSize}>
      <div className={styles.error} role="alert" data-embed-state>
        <span className={styles.stateIcon}>
          <WarningIcon />
        </span>
        <h1>{title}</h1>
        {status === 409 ? (
          <p className="mt-3 text-sm leading-6 text-muted">
            Chủ sở hữu cần xuất bản lại trang để cập nhật dữ liệu và bố cục ô.
            Sau đó bạn có thể thử tải lại.
          </p>
        ) : null}
        {status === 401 || status === 403 ? (
          <AppLink className="ui-button mt-6" href="/sign-in">
            Đăng nhập
          </AppLink>
        ) : null}
        {onRetry ? (
          <SharedButton
            className="mt-6"
            disabled={isRetrying}
            aria-busy={isRetrying}
            onClick={onRetry}
          >
            {isRetrying ? "Đang tải..." : "Thử lại"}
          </SharedButton>
        ) : null}
      </div>
    </ViewerShell>
  );
}

function getStorageKeys(slug: string) {
  return {
    mode: `sheet2web:view:${slug}:reload-mode`,
    interval: `sheet2web:view:${slug}:reload-interval`,
  };
}

export default function PublishedViewPage({
  slug,
  shareToken,
  presentation = {},
  embed = false,
  autoSize = false,
}: PublishedViewPageProps) {
  const { data: session } = useSession();
  const [editingView, setEditingView] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const visible = usePageVisibility();
  const publishedViewQuery = usePublishedView(slug, shareToken, embed);
  const { refetch } = publishedViewQuery;
  const exitEditing = useCallback(() => setEditingView(null), []);
  const refreshAfterEditing = useCallback(() => {
    void refetch();
  }, [refetch]);
  const [themeSelection, setThemeSelection] = useState<{
    slug: string;
    preset: ThemePreset;
  } | null>(null);
  const [reloadMode, setReloadMode] = useState<ReloadMode>(
    presentation.refresh ? "auto" : "manual",
  );
  const [reloadIntervalSeconds, setReloadIntervalSeconds] = useState(
    presentation.refresh ?? DEFAULT_INTERVAL_SECONDS,
  );
  const [blockedSnapshot, setBlockedSnapshot] = useState<{
    slug: string;
    shareToken?: string;
    updatedAt: number;
  } | null>(null);
  const errorStatus = getErrorStatus(publishedViewQuery.error);
  const canRetry = isRecoverableError(errorStatus);
  const hasCachedData = Boolean(publishedViewQuery.data);

  useEffect(() => {
    if (publishedViewQuery.isError && hasCachedData && !canRetry) {
      // A later network error must not reveal data hidden by an access/removal error.
      setBlockedSnapshot({
        slug,
        shareToken,
        updatedAt: publishedViewQuery.dataUpdatedAt,
      });
    } else if (publishedViewQuery.isSuccess) {
      setBlockedSnapshot(null);
    }
  }, [
    publishedViewQuery.isError,
    publishedViewQuery.isSuccess,
    publishedViewQuery.dataUpdatedAt,
    hasCachedData,
    canRetry,
    slug,
    shareToken,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const keys = getStorageKeys(slug);
    const storedMode = readLocalStorage(keys.mode);
    const storedInterval = Number(readLocalStorage(keys.interval));

    if (
      presentation.refresh === undefined &&
      (storedMode === "manual" || storedMode === "auto")
    ) {
      setReloadMode(storedMode);
    }

    if (
      presentation.refresh === undefined &&
      VIEW_REFRESH_SECONDS.some((value) => value === storedInterval)
    ) {
      setReloadIntervalSeconds(storedInterval);
    }
  }, [slug, presentation.refresh]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const keys = getStorageKeys(slug);
    if (presentation.refresh === undefined)
      writeLocalStorage(keys.mode, reloadMode);
  }, [reloadMode, slug, presentation.refresh]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const keys = getStorageKeys(slug);
    if (presentation.refresh === undefined)
      writeLocalStorage(keys.interval, String(reloadIntervalSeconds));
  }, [reloadIntervalSeconds, slug, presentation.refresh]);

  const safeInterval = useMemo(
    () => Math.max(MIN_REFRESH_INTERVAL_SECONDS, reloadIntervalSeconds),
    [reloadIntervalSeconds],
  );

  const isSnapshotBlocked =
    blockedSnapshot?.slug === slug &&
    blockedSnapshot.shareToken === shareToken &&
    blockedSnapshot.updatedAt === publishedViewQuery.dataUpdatedAt;

  const accessGranted =
    hasCachedData &&
    !isSnapshotBlocked &&
    (!publishedViewQuery.isError || canRetry);
  const { reload, remainingSeconds } = useSnapshotPolling(
    refetch,
    reloadMode === "auto",
    safeInterval,
    visible,
    accessGranted && !editingView,
  );
  const finishSourceSync = useCallback(() => {
    void reload();
  }, [reload]);
  const viewerCount = useViewPresence(
    slug,
    accessGranted,
    visible,
    shareToken,
    embed,
    finishSourceSync,
  );

  if (publishedViewQuery.isPending)
    return (
      <LoadingState
        compact={presentation.hideBar}
        embed={embed}
        autoSize={autoSize}
      />
    );

  function retry() {
    void reload();
  }

  if (
    !publishedViewQuery.data ||
    (publishedViewQuery.isError && (!canRetry || isSnapshotBlocked))
  ) {
    return (
      <ErrorState
        status={errorStatus}
        isRetrying={publishedViewQuery.isFetching}
        onRetry={canRetry || errorStatus === 409 ? retry : undefined}
        compact={presentation.hideBar}
        embed={embed}
        autoSize={autoSize}
      />
    );
  }

  const { view, snapshot } = publishedViewQuery.data;
  const canShare =
    !embed && !presentation.hideBar && view.accessMode === "public";
  const ownerTheme = getThemePreset(view.themeOverrideJson);
  const activeTheme = view.allowThemeSwitch
    ? themeSelection?.slug === slug
      ? themeSelection.preset
      : (presentation.theme ?? ownerTheme)
    : ownerTheme;

  return (
    <ViewerShell
      compact={presentation.hideBar}
      embed={embed}
      autoSize={autoSize}
    >
      <div className={styles.view}>
        {publishedViewQuery.isError ? (
          <div
            className={styles.refreshWarning}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <WarningIcon className="h-5 w-5 shrink-0" />
            <p>Chưa thể tải dữ liệu mới. Đang hiển thị dữ liệu lần trước.</p>
            <SharedButton
              variant="outlined"
              size="sm"
              disabled={publishedViewQuery.isFetching}
              aria-busy={publishedViewQuery.isFetching}
              onClick={retry}
            >
              {publishedViewQuery.isFetching ? "Đang tải..." : "Thử lại"}
            </SharedButton>
          </div>
        ) : null}
        <SharedViewRender
          tableMaxHeightClassName={embed ? "" : undefined}
          headerActions={
            canShare ? (
              <SharedButton
                variant="outlined"
                aria-haspopup="dialog"
                onClick={() => setShareOpen(true)}
              >
                <ShareIcon className="h-4 w-4" />
                Chia sẻ
              </SharedButton>
            ) : undefined
          }
          actions={
            !embed &&
            !presentation.hideBar &&
            publishedViewQuery.data.capabilities?.canEdit &&
            editingView !== view.id ? (
              <SharedButton onClick={() => setEditingView(view.id)}>
                Chỉnh sửa dữ liệu
              </SharedButton>
            ) : undefined
          }
          allowThemeSwitch={view.allowThemeSwitch}
          hideBar={presentation.hideBar}
          viewerCount={viewerCount}
          emptyTitle="Chưa có dữ liệu để hiển thị"
          headers={snapshot?.headers ?? []}
          gridLayout={snapshot?.gridLayout}
          intervalOptionsSeconds={INTERVAL_OPTIONS_SECONDS}
          intervalSeconds={safeInterval}
          isReloading={publishedViewQuery.isFetching}
          onIntervalSecondsChange={(seconds) =>
            setReloadIntervalSeconds(
              Math.max(MIN_REFRESH_INTERVAL_SECONDS, Number(seconds) || 10),
            )
          }
          onReload={() => {
            void reload();
          }}
          onReloadModeChange={setReloadMode}
          onThemeChange={(preset) => setThemeSelection({ slug, preset })}
          reloadMode={reloadMode}
          remainingSeconds={remainingSeconds}
          rowCount={snapshot?.rowCount ?? 0}
          rows={snapshot?.rows ?? []}
          themePreset={activeTheme}
          title={view.name}
          updatedAtLabel={formatDateTime(
            snapshot?.fetchedAt ?? view.lastPublishedAt,
          )}
        >
          {!embed &&
          !presentation.hideBar &&
          publishedViewQuery.data.capabilities?.canEdit &&
          editingView === view.id ? (
            <EditableViewGrid
              key={`${view.id}:${session?.user.id ?? "anonymous"}`}
              viewId={view.id}
              title={view.name}
              theme={activeTheme}
              onExit={exitEditing}
              onSaved={refreshAfterEditing}
            />
          ) : undefined}
        </SharedViewRender>
        {canShare && shareOpen ? (
          <ViewShareDialog
            url={`/v/${encodeURIComponent(view.slug)}`}
            name={view.name}
            allowThemeSwitch={view.allowThemeSwitch}
            initialPresentation={{
              theme: view.allowThemeSwitch ? activeTheme : undefined,
              refresh: reloadMode === "auto" ? safeInterval : 0,
              hideBar: true,
            }}
            onClose={() => setShareOpen(false)}
          />
        ) : null}
      </div>
    </ViewerShell>
  );
}
