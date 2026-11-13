import type { GridLayout } from "./grid-layout";
export type TextCellChange = { row: number; column: number; value: string };
export type CellEditContext = {
  revision: string;
  cells: Array<{ row: number; column: number; value?: string }>;
  saveDelaySeconds: number;
  grid: {
    headers: string[];
    rows: string[][];
    rowCount: number;
    gridLayout: GridLayout;
  };
};
export type SubmitCellChanges = {
  batchId: string;
  baseRevision: string;
  changes: TextCellChange[];
};
export type CellChangeStatus = {
  batchId: string;
  status: "pending" | "applied" | "error";
  message: string | null;
  retryAfterSeconds: number | null;
  changes?: TextCellChange[];
};
