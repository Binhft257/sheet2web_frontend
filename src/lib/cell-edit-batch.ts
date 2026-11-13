import type {
  CellEditContext,
  SubmitCellChanges,
  TextCellChange,
} from "@/src/types/cell-edit";
import type { GridLayout } from "@/src/types/grid-layout";
import { gridCellValue } from "@/src/lib/grid-model";

/** Edit the raw numeric value, rather than its currency/percentage display. */
export function cellEditValue(
  context: CellEditContext,
  row: number,
  column: number,
) {
  return (
    context.cells.find((cell) => cell.row === row && cell.column === column)
      ?.value ??
    gridCellValue(
      context.grid.headers,
      context.grid.rows,
      context.grid.gridLayout,
      row,
      column,
    )
  );
}

/** Stay below HTTP body limits and submit larger drafts in confirmed, sequential batches. */
export function createCellChangeBatch(
  changes: TextCellChange[],
  revision: string,
  batchId = crypto.randomUUID(),
): SubmitCellChanges | null {
  const result: SubmitCellChanges = {
    batchId,
    baseRevision: revision,
    changes: [],
  };
  const encoder = new TextEncoder();
  for (const change of changes.slice(0, 100)) {
    const candidate = { ...result, changes: [...result.changes, change] };
    if (encoder.encode(JSON.stringify(candidate)).byteLength > 64 * 1024) break;
    result.changes.push(change);
  }
  return result.changes.length ? result : null;
}

export function removeConfirmedChanges(
  drafts: Record<string, TextCellChange>,
  confirmed: TextCellChange[],
) {
  const remaining = { ...drafts };
  for (const change of confirmed) {
    const key = `${change.row}:${change.column}`;
    if (remaining[key]?.value === change.value) delete remaining[key];
  }
  return remaining;
}

/** One draft per cell; restoring the source value removes the unsaved change. */
export function updateCellDraft(
  drafts: Record<string, TextCellChange>,
  change: TextCellChange,
  sourceValue: string | undefined,
) {
  if (sourceValue === undefined) return drafts;
  const key = `${change.row}:${change.column}`;
  if (change.value === sourceValue) {
    if (!drafts[key]) return drafts;
    const remaining = { ...drafts };
    delete remaining[key];
    return remaining;
  }
  if (drafts[key]?.value === change.value) return drafts;
  return { ...drafts, [key]: change };
}

export function sameEditableCoordinates(
  previous: GridLayout | undefined,
  next: GridLayout,
): boolean {
  const coordinates = (layout: GridLayout | undefined) => [
    layout?.sheetId,
    layout?.rowMap,
    layout?.columnMap,
    layout?.merges,
  ];
  return (
    JSON.stringify(coordinates(previous)) === JSON.stringify(coordinates(next))
  );
}
