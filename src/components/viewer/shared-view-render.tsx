import { SharedButton } from "@/src/components/share";
import { TableIcon, EyeIcon } from "@/src/components/common/icons";
import type { ReactNode } from "react";
import ViewerTable from "@/src/components/viewer/viewer-table";
import type { ThemePreset } from "@/src/types/view";
import type { GridLayout } from "@/src/types/grid-layout";
import { VIEW_THEMES } from "@/src/lib/view-themes";
import styles from "./published-view.module.css";

export type ReloadMode = "manual" | "auto";

type SharedViewRenderProps = {
  headingLevel?: "h1" | "h2";
  title: string;
  rowCount: number;
  updatedAtLabel: string;
  headers: string[];
  rows: string[][];
  themePreset: ThemePreset;
  gridLayout?: GridLayout | null;
  allowThemeSwitch?: boolean;
  onThemeChange?: (theme: ThemePreset) => void;
  reloadMode: ReloadMode;
  onReloadModeChange: (mode: ReloadMode) => void;
  intervalSeconds: number;
  onIntervalSecondsChange: (seconds: number) => void;
  intervalOptionsSeconds?: number[];
  remainingSeconds: number | null;
  onReload: () => void;
  isReloading?: boolean;
  isReloadDisabled?: boolean;
  reloadLabel?: string;
  showReloadInAuto?: boolean;
  children?: ReactNode;
  actions?: ReactNode;
  headerActions?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  tableMaxHeightClassName?: string;
  notice?: string;
  hideBar?: boolean;
  viewerCount?: number;
};

export default function SharedViewRender({
  headingLevel: Heading = "h1",
  title,
  rowCount,
  updatedAtLabel,
  headers,
  rows,
  themePreset,
  gridLayout,
  allowThemeSwitch = false,
  onThemeChange,
  reloadMode,
  onReloadModeChange,
  intervalSeconds,
  onIntervalSecondsChange,
  intervalOptionsSeconds = [10, 30, 60],
  remainingSeconds,
  onReload,
  isReloading = false,
  isReloadDisabled = false,
  reloadLabel = "Reload",
  showReloadInAuto = false,
  children,
  actions,
  headerActions,
  emptyTitle = "Chưa có dữ liệu để hiển thị",
  emptyDescription,
  tableMaxHeightClassName = "max-h-[calc(100vh-220px)]",
  notice,
  hideBar = false,
  viewerCount,
}: SharedViewRenderProps) {
  const EmptyHeading = Heading === "h1" ? "h2" : "h3";

  return (
    <div
      className={styles.view}
      data-embedded={Heading === "h2" ? "true" : undefined}
    >
      {!hideBar ? (
        <header className={styles.header}>
          <div className={styles.headingRow}>
            <div className={styles.identity}>
              <Heading>{title}</Heading>
              <div className={styles.metadata}>
                <span>{rowCount} dòng</span>
                <span>Cập nhật {updatedAtLabel}</span>
                {viewerCount !== undefined ? (
                  <span
                    className={styles.viewerCount}
                    title="Số phiên đang xem ước tính"
                  >
                    <EyeIcon />
                    {viewerCount} đang xem
                  </span>
                ) : null}
              </div>
            </div>
            {allowThemeSwitch || headerActions ? (
              <div className={styles.headerActions}>
                {allowThemeSwitch ? (
                  <div
                    className={styles.segmented}
                    role="group"
                    aria-label="Giao diện bảng"
                  >
                    {VIEW_THEMES.map(({ value, label }) => (
                      <button
                        className={styles.choice}
                        key={value}
                        onClick={() => onThemeChange?.(value)}
                        aria-pressed={value === themePreset}
                        type="button"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                ) : null}
                {headerActions}
              </div>
            ) : null}
          </div>
          <div className={styles.toolbar}>
            <div className={styles.controls}>
              <div
                className={styles.segmented}
                data-preview-control="reload-mode"
                role="group"
                aria-label="Chế độ tải lại"
              >
                <button
                  className={styles.choice}
                  onClick={() => onReloadModeChange("manual")}
                  aria-pressed={reloadMode === "manual"}
                  type="button"
                >
                  Thủ công
                </button>
                <button
                  className={styles.choice}
                  onClick={() => onReloadModeChange("auto")}
                  aria-pressed={reloadMode === "auto"}
                  type="button"
                >
                  Tự động
                </button>
              </div>
              {reloadMode === "auto" ? (
                <label className={styles.interval}>
                  <span>Chu kỳ</span>
                  <select
                    onChange={(event) =>
                      onIntervalSecondsChange(Number(event.target.value))
                    }
                    value={intervalSeconds}
                  >
                    {intervalOptionsSeconds.map((option) => (
                      <option key={option} value={option}>
                        {option} giây
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {reloadMode === "manual" || showReloadInAuto ? (
                <SharedButton
                  disabled={isReloading || isReloadDisabled}
                  aria-busy={isReloading}
                  onClick={onReload}
                  data-action="reload"
                >
                  {isReloading ? "Đang tải..." : reloadLabel}
                </SharedButton>
              ) : null}
            </div>
            {reloadMode === "auto" ? (
              <p className={styles.refreshHint}>
                Tải lại sau {remainingSeconds ?? intervalSeconds} giây
              </p>
            ) : null}
          </div>
        </header>
      ) : (
        <Heading className="sr-only">{title}</Heading>
      )}
      {actions && !hideBar ? (
        <div className="flex flex-wrap justify-end gap-3">{actions}</div>
      ) : null}
      {notice ? (
        <p className="px-6 text-xs leading-6 text-muted" role="status">
          {notice}
        </p>
      ) : null}
      {children ??
        (rows.length === 0 &&
        !(gridLayout?.rowCount && gridLayout?.columnCount) ? (
          <div className={styles.empty} data-embed-state>
            <span className={styles.stateIcon}>
              <TableIcon />
            </span>
            <EmptyHeading>{emptyTitle}</EmptyHeading>
            {emptyDescription ? <p>{emptyDescription}</p> : null}
          </div>
        ) : (
          <ViewerTable
            headers={headers}
            rows={rows}
            themePreset={themePreset}
            gridLayout={gridLayout}
            tableMaxHeightClassName={tableMaxHeightClassName}
            caption={title}
          />
        ))}
    </div>
  );
}
