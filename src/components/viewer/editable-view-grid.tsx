"use client";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import GridTable from "./grid-table";
import Modal from "@/src/components/common/modal";
import ConfirmDialog from "@/src/components/common/confirm-dialog";
import Toast from "@/src/components/common/toast";
import useConfirmDialog from "@/src/hooks/use-confirm-dialog";
import useCellEditing from "@/src/hooks/viewer/use-cell-editing";
import { SharedButton } from "@/src/components/share";
import type { ThemePreset } from "@/src/types/view";
import { gridCellValue } from "@/src/lib/grid-model";
import { cellEditValue } from "@/src/lib/cell-edit-batch";
import type { GridRenderCell } from "@/src/lib/grid-model";

function columnName(index: number) {
  let name = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

function EditableViewGrid({
  viewId,
  title,
  theme,
  onExit,
  onSaved,
}: {
  viewId: string;
  title: string;
  theme: ThemePreset;
  onExit: () => void;
  onSaved: () => void;
}) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const notifySaved = useCallback(() => {
    setToastMessage("Đã lưu vào Google Sheets.");
  }, []);
  const editor = useCellEditing(viewId, onSaved, notifySaved);
  const [selected, setSelected] = useState<GridRenderCell | null>(null),
    [text, setText] = useState("");
  const confirmation = useConfirmDialog();
  const input = useRef<HTMLTextAreaElement>(null);
  const allowed = useMemo(
    () =>
      new Set(
        editor.query.data?.cells.map((cell) => `${cell.row}:${cell.column}`) ??
          [],
      ),
    [editor.query.data],
  );
  const count = Object.keys(editor.drafts).length;
  const activateCell = useCallback(
    (cell: GridRenderCell) => {
      setToastMessage(null);
      setText(
        editor.drafts[`${cell.row}:${cell.column}`]?.value ??
          (editor.query.data
            ? cellEditValue(editor.query.data, cell.row, cell.column)
            : undefined) ??
          cell.value,
      );
      setSelected(cell);
    },
    [editor.drafts, editor.query.data],
  );
  const editingControls = useMemo(
    () => ({
      allowed,
      values: editor.state.structuralConflict
        ? {}
        : Object.fromEntries(
            Object.entries(editor.drafts).map(([key, value]) => [
              key,
              value.value,
            ]),
          ),
      disabled: editor.editingBlocked,
      onActivate: activateCell,
    }),
    [
      allowed,
      editor.state.structuralConflict,
      editor.drafts,
      editor.editingBlocked,
      activateCell,
    ],
  );
  if (editor.query.isPending)
    return (
      <div className="ui-panel p-6" role="status">
        Đang kiểm tra dữ liệu và các ô được phép sửa…
      </div>
    );
  if (!editor.query.data)
    return (
      <div className="ui-panel p-6">
        <p className="ui-alert" role="alert">
          {editor.query.error?.message ?? "Không thể mở chế độ sửa."}
        </p>
        <div className="mt-4 flex gap-3">
          <SharedButton onClick={() => void editor.query.refetch()}>
            Thử lại
          </SharedButton>
          <SharedButton variant="outlined" onClick={onExit}>
            Về chế độ xem
          </SharedButton>
        </div>
      </div>
    );
  const grid = editor.query.data.grid;
  function save() {
    setToastMessage(null);
    void editor.save();
  }
  function exit() {
    if (
      !editor.unsentCount &&
      (editor.state.kind === "pending" ||
        editor.state.kind === "refreshing" ||
        editor.state.kind === "saved")
    ) {
      onExit();
      return;
    }
    if (count)
      confirmation.requestConfirmation({
        title: "Bỏ thay đổi chưa lưu?",
        message: editor.busy
          ? "Phần chưa gửi sẽ bị bỏ. Lượt lưu đã gửi vẫn tiếp tục được xử lý."
          : "Các nội dung chưa gửi sẽ không được lưu lên Google Sheets.",
        confirmLabel: "Bỏ thay đổi",
        errorMessage: "Chưa thể đóng chế độ sửa.",
        onConfirm: async () => {
          editor.discardDrafts();
          onExit();
        },
      });
    else onExit();
  }
  return (
    <div className="space-y-4">
      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
      <section className="ui-panel p-5" aria-label="Chỉnh sửa dữ liệu">
        {editor.query.isError ? (
          <div className="ui-alert mb-4" role="alert">
            <p>
              Chưa tải được dữ liệu mới. Nội dung đang sửa vẫn được giữ; hãy thử
              lại trước khi lưu.
            </p>
            <SharedButton
              className="mt-3"
              size="sm"
              variant="outlined"
              onClick={() =>
                void (editor.state.failedBatch || editor.state.kind === "saved"
                  ? editor.reloadAfterConflict()
                  : editor.query.refetch())
              }
            >
              Thử tải lại
            </SharedButton>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="ui-subsection-title">Chỉnh sửa dữ liệu</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {editor.state.kind !== "error" ? (
              <SharedButton
                disabled={!count || editor.editingBlocked}
                onClick={save}
              >
                {editor.busy ? "Đang lưu…" : "Lưu vào Google Sheets"}
              </SharedButton>
            ) : null}
            <SharedButton
              variant="outlined"
              disabled={
                editor.state.kind === "sending" ||
                Boolean(editor.state.batchId && editor.state.kind === "error")
              }
              onClick={exit}
            >
              {count && !editor.busy ? "Hủy chỉnh sửa" : "Xong"}
            </SharedButton>
          </div>
        </div>
        <details className="mt-2 text-sm text-muted">
          <summary className="cursor-pointer hover:text-ink">
            Các ô chỉ đọc
          </summary>
          <p className="ui-field-help">
            Ô công thức, ngày/giờ, hộp kiểm và vùng bảo vệ không thể chỉnh sửa.
          </p>
        </details>

        <p className="mt-3 text-sm text-ink" role="status" aria-live="polite">
          {editor.state.message ??
            (editor.busy
              ? "Đang lưu…"
              : count
                ? `${count} ô chưa lưu`
                : "Chưa có thay đổi.")}
        </p>
        {editor.state.kind === "error" ? (
          <div className="mt-3 flex flex-wrap gap-3">
            {editor.state.failedBatch ? (
              <SharedButton
                variant="outlined"
                onClick={() => void editor.reloadAfterConflict()}
              >
                Tải bản mới để đối chiếu
              </SharedButton>
            ) : null}
            <SharedButton
              disabled={Boolean(
                editor.busy ||
                editor.query.isFetching ||
                editor.query.isError ||
                (editor.state.failedBatch &&
                  (!editor.state.reviewed || editor.state.structuralConflict)),
              )}
              onClick={save}
            >
              {editor.state.failedBatch
                ? "Lưu lại sau khi kiểm tra"
                : "Thử lại lượt lưu"}
            </SharedButton>
            {count && !editor.state.batchId ? (
              <SharedButton
                variant="outlined"
                onClick={() =>
                  confirmation.requestConfirmation({
                    title: "Bỏ nội dung đang sửa?",
                    message: "Bạn sẽ quay lại dữ liệu nguồn hiện tại.",
                    confirmLabel: "Bỏ thay đổi",
                    errorMessage: "Không thể bỏ thay đổi.",
                    onConfirm: async () => editor.discardDrafts(),
                  })
                }
              >
                Bỏ thay đổi
              </SharedButton>
            ) : null}
          </div>
        ) : null}
        {editor.state.kind === "saved" && count ? (
          <SharedButton
            className="mt-3"
            variant="outlined"
            onClick={() => void editor.reloadAfterConflict()}
          >
            Tải dữ liệu mới
          </SharedButton>
        ) : null}
        {editor.state.failedBatch && count ? (
          <div
            className="mt-4 max-h-80 space-y-4 overflow-y-auto rounded-lg border border-line p-4"
            aria-label="Đối chiếu thay đổi"
          >
            {Object.values(editor.drafts).map((change) => (
              <div key={`${change.row}:${change.column}`}>
                <p className="text-sm font-medium text-ink">
                  Ô hiển thị {change.row + 1}, {change.column + 1}
                </p>
                <p className="ui-field-help whitespace-pre-wrap [overflow-wrap:anywhere]">
                  Bản đã tải:{" "}
                  {gridCellValue(
                    grid.headers,
                    grid.rows,
                    grid.gridLayout,
                    change.row,
                    change.column,
                  ) ?? "Ô không còn ở vị trí cũ"}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink [overflow-wrap:anywhere]">
                  Bạn đang sửa: {change.value || "(Ô trống)"}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </section>
      <GridTable
        {...grid}
        caption={title}
        themePreset={theme}
        gridLayout={grid.gridLayout}
        editing={editingControls}
      />
      {selected ? (
        <Modal
          open
          title={`Sửa ô ${columnName(grid.gridLayout.columnMap[selected.column])}${grid.gridLayout.rowMap[selected.row] + 1}`}
          onClose={() => setSelected(null)}
          initialFocusRef={input}
        >
          <form
            className="ui-modal-form"
            onSubmit={(event) => {
              event.preventDefault();
              editor.updateDraft({
                row: selected.row,
                column: selected.column,
                value: text,
              });
              setSelected(null);
            }}
          >
            <div className="ui-modal-body">
              <label className="ui-field-label" htmlFor="edit-cell-text">
                Nội dung ô
              </label>
              <textarea
                ref={input}
                className="ui-form-control min-h-40 resize-y"
                id="edit-cell-text"
                maxLength={10000}
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={6}
              />
              <p className="ui-field-help">
                {text.length.toLocaleString("vi-VN")} / 10.000 ký tự
              </p>
            </div>
            <div className="ui-modal-footer">
              <SharedButton
                variant="outlined"
                onClick={() => setSelected(null)}
              >
                Hủy
              </SharedButton>
              <SharedButton type="submit">Áp dụng</SharedButton>
            </div>
          </form>
        </Modal>
      ) : null}
      {confirmation.dialogProps ? (
        <ConfirmDialog {...confirmation.dialogProps} />
      ) : null}
    </div>
  );
}

export default memo(EditableViewGrid);
