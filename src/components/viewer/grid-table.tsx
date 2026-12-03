"use client";

import { memo, useMemo, useState } from "react";
import type { GridLayout } from "@/src/types/grid-layout";
import type { ThemePreset } from "@/src/types/view";
import { createGridModel, type GridRenderCell } from "@/src/lib/grid-model";
import styles from "./grid-table.module.css";

export type GridEditingControls = {
  allowed: Set<string>;
  values: Record<string, string>;
  disabled: boolean;
  onActivate: (cell: GridRenderCell) => void;
};

type GridTableProps = {
  editing?: GridEditingControls;
  headers: string[];
  rows: string[][];
  gridLayout: GridLayout;
  themePreset: ThemePreset;
  caption?: string;
  tableMaxHeightClassName?: string;
};

function GridTable({
  editing,
  headers,
  rows,
  gridLayout,
  themePreset,
  caption = "Dữ liệu được chia sẻ",
  tableMaxHeightClassName = "max-h-[calc(100vh-220px)]",
}: GridTableProps) {
  const [focused, setFocused] = useState<string | null>(null);
  const firstEditable = editing?.allowed.values().next().value;
  const model = useMemo(
    () => createGridModel(headers, rows, gridLayout),
    [headers, rows, gridLayout],
  );
  if (!model)
    return (
      <p className={styles.notice} role="alert">
        Chưa thể hiển thị bố cục của trang này. Hãy tải lại dữ liệu hoặc liên hệ
        chủ sở hữu để xuất bản lại.
      </p>
    );

  return (
    <div
      className={`${styles.surface} ${styles.panel}`}
      data-theme={themePreset}
      data-embed-table
      style={{ width: model.width + 2 }}
    >
      <div
        className={`${styles.viewport} ${tableMaxHeightClassName}`}
        role="region"
        data-embed-viewport
        tabIndex={0}
        aria-label="Bảng dữ liệu, có thể cuộn ngang và dọc"
      >
        <div
          className={styles.grid}
          role={editing ? "grid" : "table"}
          data-embed-grid
          aria-readonly={editing ? editing.disabled : undefined}
          onKeyDown={(event) => {
            if (
              !editing ||
              !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
                event.key,
              )
            )
              return;
            const current = document.activeElement as HTMLElement | null;
            let r = Number(current?.dataset.editRow),
              c = Number(current?.dataset.editColumn);
            if (!Number.isInteger(r) || !Number.isInteger(c)) return;
            const dr =
              event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
            const dc =
              event.key === "ArrowLeft"
                ? -1
                : event.key === "ArrowRight"
                  ? 1
                  : 0;
            for (
              let i = 0;
              i < gridLayout.rowCount + gridLayout.columnCount;
              i++
            ) {
              r += dr;
              c += dc;
              if (
                r < 0 ||
                c < 0 ||
                r >= gridLayout.rowCount ||
                c >= gridLayout.columnCount
              )
                break;
              const next = event.currentTarget.querySelector<HTMLElement>(
                `[data-edit-row="${r}"][data-edit-column="${c}"][data-editable="true"]`,
              );
              if (next) {
                event.preventDefault();
                next.focus();
                next.scrollIntoView({ block: "nearest", inline: "nearest" });
                break;
              }
            }
          }}
          aria-label={caption}
          aria-rowcount={gridLayout.rowCount}
          aria-colcount={gridLayout.columnCount}
          style={{
            width: model.width,
            gridTemplateColumns: model.columnWidths
              .map((width) => `${width}px`)
              .join(" "),
            gridTemplateRows: model.rowHeights
              .map((height, row) =>
                model.rowCanGrow[row]
                  ? `minmax(${height}px, max-content)`
                  : `${height}px`,
              )
              .join(" "),
          }}
        >
          {model.rows.map((cells, row) => (
            <div
              className={styles.row}
              role="row"
              aria-rowindex={row + 1}
              key={row}
            >
              {cells.map((cell) => (
                <div
                  key={cell.column}
                  className={styles.cell}
                  role={
                    cell.isHeader
                      ? "columnheader"
                      : editing
                        ? "gridcell"
                        : "cell"
                  }
                  data-edit-row={editing ? cell.row : undefined}
                  data-edit-column={editing ? cell.column : undefined}
                  data-editable={
                    editing?.allowed.has(`${cell.row}:${cell.column}`) ??
                    undefined
                  }
                  aria-readonly={
                    editing
                      ? editing.disabled ||
                        !editing.allowed.has(`${cell.row}:${cell.column}`)
                      : undefined
                  }
                  tabIndex={
                    editing?.allowed.has(`${cell.row}:${cell.column}`)
                      ? (focused ?? firstEditable) ===
                        `${cell.row}:${cell.column}`
                        ? 0
                        : -1
                      : undefined
                  }
                  onFocus={
                    editing
                      ? () => setFocused(`${cell.row}:${cell.column}`)
                      : undefined
                  }
                  onClick={
                    editing &&
                    !editing.disabled &&
                    editing.allowed.has(`${cell.row}:${cell.column}`)
                      ? () => editing.onActivate(cell)
                      : undefined
                  }
                  onKeyDown={
                    editing &&
                    !editing.disabled &&
                    editing.allowed.has(`${cell.row}:${cell.column}`)
                      ? (event) => {
                          if (event.key === "Enter" || event.key === "F2") {
                            event.preventDefault();
                            editing.onActivate(cell);
                          }
                        }
                      : undefined
                  }
                  aria-colindex={cell.column + 1}
                  aria-rowspan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                  aria-colspan={
                    cell.columnSpan > 1 ? cell.columnSpan : undefined
                  }
                  data-header={cell.isHeader}
                  data-last-column={
                    cell.column + cell.columnSpan === gridLayout.columnCount
                  }
                  data-last-row={
                    cell.row + cell.rowSpan === gridLayout.rowCount
                  }
                  data-even={cell.row % 2 === 0}
                  data-vertical={cell.verticalAlignment}
                  data-wrap={cell.wrapStrategy}
                  style={{
                    gridRow: `${cell.row + 1} / span ${cell.rowSpan}`,
                    gridColumn: `${cell.column + 1} / span ${cell.columnSpan}`,
                  }}
                >
                  <div
                    className={styles.content}
                    style={{
                      textAlign: cell.horizontalAlignment.toLowerCase() as
                        | "left"
                        | "center"
                        | "right",
                      justifyContent:
                        cell.horizontalAlignment === "RIGHT"
                          ? "flex-end"
                          : cell.horizontalAlignment === "CENTER"
                            ? "center"
                            : "flex-start",
                      marginLeft: -cell.overflowLeft,
                      width:
                        cell.overflowLeft || cell.overflowRight
                          ? `calc(100% + ${cell.overflowLeft + cell.overflowRight}px)`
                          : "100%",
                    }}
                  >
                    {editing?.values[`${cell.row}:${cell.column}`] ??
                      cell.value}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default memo(GridTable);
