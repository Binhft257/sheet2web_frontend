import type { GridCellLayout, GridLayout } from "@/src/types/grid-layout";

export type GridRenderCell = GridCellLayout & {
  value: string;
  rowSpan: number;
  columnSpan: number;
  isHeader: boolean;
  overflowLeft: number;
  overflowRight: number;
};

export type GridRenderModel = {
  rows: GridRenderCell[][];
  width: number;
  columnWidths: number[];
  rowHeights: number[];
  rowCanGrow: boolean[];
};

const horizontal = new Set(["LEFT", "CENTER", "RIGHT"]);
const vertical = new Set(["TOP", "MIDDLE", "BOTTOM"]);
const wrapping = new Set(["WRAP", "CLIP", "OVERFLOW_CELL"]);

function validLayout(layout: GridLayout): boolean {
  const { rowCount, columnCount } = layout;
  return (
    layout.version === 1 &&
    Number.isInteger(rowCount) &&
    rowCount >= 0 &&
    rowCount <= 2000 &&
    Number.isInteger(columnCount) &&
    columnCount >= 0 &&
    columnCount <= 100 &&
    rowCount * columnCount <= 100_000 &&
    (layout.headerRowIndex === null ||
      (layout.headerRowIndex === 0 && rowCount > 0)) &&
    Array.isArray(layout.rowMap) &&
    layout.rowMap.length === rowCount &&
    Array.isArray(layout.columnMap) &&
    layout.columnMap.length === columnCount &&
    Array.isArray(layout.rowDimensions) &&
    layout.rowDimensions.length === rowCount &&
    Array.isArray(layout.columnDimensions) &&
    layout.columnDimensions.length === columnCount &&
    [...layout.rowDimensions, ...layout.columnDimensions].every(
      (dimension) =>
        dimension && Number.isFinite(dimension.sizePx) && dimension.sizePx > 0,
    ) &&
    Array.isArray(layout.merges) &&
    Array.isArray(layout.cellLayouts)
  );
}

/** Reads one visible cell without building the full render model. */
export function gridCellValue(
  headers: string[],
  rows: string[][],
  layout: GridLayout,
  row: number,
  column: number,
): string | undefined {
  if (
    row < 0 ||
    row >= layout.rowCount ||
    column < 0 ||
    column >= layout.columnCount
  )
    return undefined;
  const value =
    layout.headerRowIndex === 0 && row === 0
      ? headers[column]
      : rows[row - (layout.headerRowIndex === 0 ? 1 : 0)]?.[column];
  return typeof value === "string" ? value : "";
}

/** Reconstructs the visible rectangle without inserting generated headers or moving blank cells. */
export function createGridModel(
  headers: string[],
  rows: string[][],
  layout: GridLayout,
): GridRenderModel | null {
  if (!validLayout(layout)) return null;
  const { rowCount, columnCount } = layout;
  const columnWidths = layout.columnDimensions.map(
    (dimension) => dimension.sizePx,
  );
  const rowHeights = layout.rowDimensions.map((dimension) => dimension.sizePx);
  const rowCanGrow = Array<boolean>(rowCount).fill(false);
  const occupied = new Uint8Array(rowCount * columnCount);
  const anchors = new Map<number, GridLayout["merges"][number]>();
  for (const merge of layout.merges) {
    if (
      !merge ||
      ![merge.startRow, merge.endRow, merge.startColumn, merge.endColumn].every(
        Number.isInteger,
      ) ||
      merge.startRow < 0 ||
      merge.startColumn < 0 ||
      merge.endRow > rowCount ||
      merge.endColumn > columnCount ||
      merge.startRow >= merge.endRow ||
      merge.startColumn >= merge.endColumn
    )
      return null;
    const anchor = merge.startRow * columnCount + merge.startColumn;
    anchors.set(anchor, merge);
    for (let r = merge.startRow; r < merge.endRow; r++) {
      for (let c = merge.startColumn; c < merge.endColumn; c++) {
        const index = r * columnCount + c;
        if (occupied[index]) return null;
        occupied[index] = index === anchor ? 1 : 2;
      }
    }
  }
  const formats = new Map<number, GridCellLayout>();
  for (const cell of layout.cellLayouts) {
    if (
      !cell ||
      !Number.isInteger(cell.row) ||
      !Number.isInteger(cell.column) ||
      cell.row < 0 ||
      cell.row >= rowCount ||
      cell.column < 0 ||
      cell.column >= columnCount ||
      !horizontal.has(cell.horizontalAlignment) ||
      !vertical.has(cell.verticalAlignment) ||
      !wrapping.has(cell.wrapStrategy)
    )
      return null;
    formats.set(cell.row * columnCount + cell.column, cell);
  }
  const valueAt = (row: number, column: number) =>
    gridCellValue(headers, rows, layout, row, column) ?? "";
  const result: GridRenderCell[][] = [];
  for (let r = 0; r < rowCount; r++) {
    const cells: GridRenderCell[] = [];
    for (let c = 0; c < columnCount; c++) {
      const index = r * columnCount + c;
      if (occupied[index] === 2) continue;
      const merge = anchors.get(index);
      const format = formats.get(index);
      const cell: GridRenderCell = {
        row: r,
        column: c,
        value: merge?.contentHidden ? "" : valueAt(r, c),
        rowSpan: merge ? merge.endRow - merge.startRow : 1,
        columnSpan: merge ? merge.endColumn - merge.startColumn : 1,
        horizontalAlignment: format?.horizontalAlignment ?? "LEFT",
        verticalAlignment: format?.verticalAlignment ?? "BOTTOM",
        wrapStrategy: format?.wrapStrategy ?? "OVERFLOW_CELL",
        isHeader: layout.headerRowIndex === r,
        overflowLeft: 0,
        overflowRight: 0,
      };
      // Google can report the base row height for automatically sized wrapped
      // text. Let those tracks fit the theme's text without shrinking source
      // dimensions or exposing content hidden by an explicit CLIP strategy.
      if (cell.value && cell.wrapStrategy === "WRAP") {
        for (let row = r; row < r + cell.rowSpan; row++) rowCanGrow[row] = true;
      }
      // Overflow can enter only adjacent empty, unmerged cells in the same row.
      if (!merge && cell.value && cell.wrapStrategy === "OVERFLOW_CELL") {
        if (cell.horizontalAlignment !== "LEFT") {
          for (
            let next = c - 1;
            next >= 0 &&
            !occupied[r * columnCount + next] &&
            valueAt(r, next) === "";
            next--
          )
            cell.overflowLeft += columnWidths[next];
        }
        if (cell.horizontalAlignment !== "RIGHT") {
          for (
            let next = c + 1;
            next < columnCount &&
            !occupied[r * columnCount + next] &&
            valueAt(r, next) === "";
            next++
          )
            cell.overflowRight += columnWidths[next];
        }
        if (cell.horizontalAlignment === "CENTER") {
          const space = Math.min(cell.overflowLeft, cell.overflowRight);
          cell.overflowLeft = cell.overflowRight = space;
        }
      }
      cells.push(cell);
    }
    result.push(cells);
  }
  return {
    rows: result,
    columnWidths,
    rowHeights,
    rowCanGrow,
    width: columnWidths.reduce((total, width) => total + width, 0),
  };
}
