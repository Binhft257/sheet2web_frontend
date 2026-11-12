/** GridLayout v1: zero-based coordinates, exclusive end indices, visible-grid spans. */
export type GridRange = {
  startRow: number;
  endRow: number;
  startColumn: number;
  endColumn: number;
};

export type GridCellLayout = {
  row: number;
  column: number;
  horizontalAlignment: "LEFT" | "CENTER" | "RIGHT";
  verticalAlignment: "TOP" | "MIDDLE" | "BOTTOM";
  wrapStrategy: "WRAP" | "CLIP" | "OVERFLOW_CELL";
};

export type GridLayout = {
  version: 1;
  sheetId: number;
  sourceRange: GridRange;
  rowCount: number;
  columnCount: number;
  rowMap: number[];
  columnMap: number[];
  rowDimensions: { sizePx: number }[];
  columnDimensions: { sizePx: number }[];
  merges: (GridRange & { contentHidden: boolean })[];
  cellLayouts: GridCellLayout[];
  headerRowIndex: 0 | null;
};

export type GridIssue = {
  code:
    | "HIDDEN_DIMENSIONS_REMOVED"
    | "CHARTS_UNSUPPORTED"
    | "IMAGES_UNSUPPORTED"
    | "IMAGE_DETECTION_INCOMPLETE"
    | "PREVIEW_TRUNCATED"
    | "DIMENSION_SIZE_DEFAULTED";
};
