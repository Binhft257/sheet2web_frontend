"use client";

import { memo, useMemo } from "react";
import type { GridLayout } from "@/src/types/grid-layout";
import type { ThemePreset } from "@/src/types/view";
import { createGridModel } from "@/src/lib/grid-model";
import styles from "./grid-table.module.css";

type GridTableProps = {
  headers: string[];
  rows: string[][];
  gridLayout: GridLayout;
  themePreset: ThemePreset;
  caption?: string;
  tableMaxHeightClassName?: string;
};

function GridTable({
  headers,
  rows,
  gridLayout,
  themePreset,
  caption = "Dữ liệu được chia sẻ",
  tableMaxHeightClassName = "max-h-[calc(100vh-220px)]",
}: GridTableProps) {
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
      style={{ width: model.width + 2 }}
    >
      <div
        className={`${styles.viewport} ${tableMaxHeightClassName}`}
        role="region"
        tabIndex={0}
        aria-label="Bảng dữ liệu, có thể cuộn ngang và dọc"
      >
        <div
          className={styles.grid}
          role="table"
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
                  role={cell.isHeader ? "columnheader" : "cell"}
                  aria-colindex={cell.column + 1}
                  aria-rowspan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                  aria-colspan={
                    cell.columnSpan > 1 ? cell.columnSpan : undefined
                  }
                  data-header={cell.isHeader}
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
                    {cell.value}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className={styles.hint}>
        Cuộn trong bảng để xem đầy đủ nội dung. Đổi giao diện vẫn giữ nguyên bố
        cục ô.
      </p>
    </div>
  );
}

export default memo(GridTable);
