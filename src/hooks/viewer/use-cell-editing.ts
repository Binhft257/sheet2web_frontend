"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CellEditError,
  getCellChangeStatus,
  getCellEditContext,
  submitCellChanges,
} from "@/src/services/cell-edit.service";
import type { SubmitCellChanges, TextCellChange } from "@/src/types/cell-edit";
import { readLocalStorage, writeLocalStorage } from "@/src/lib/browser-storage";
import {
  createCellChangeBatch,
  cellEditValue,
  removeConfirmedChanges,
  sameEditableCoordinates,
  updateCellDraft,
} from "@/src/lib/cell-edit-batch";
import { useSession } from "next-auth/react";

type SaveState = {
  kind: "idle" | "sending" | "pending" | "refreshing" | "saved" | "error";
  message?: string;
  batchId?: string;
  failedBatch?: boolean;
  reviewed?: boolean;
  structuralConflict?: boolean;
  recovered?: boolean;
  submittedCount?: number;
};

export default function useCellEditing(
  viewId: string,
  onSaved: () => void,
  onCompleted?: () => void,
) {
  const { data: session } = useSession();
  const storageKey = `sheet2web:cell-edit:${session?.user.id ?? "unknown"}:${viewId}`;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["view-edit-context", viewId, session?.user.id ?? "anonymous"],
    queryFn: () => getCellEditContext(viewId),
    enabled: Boolean(session?.user.id),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
    staleTime: 0,
  });
  const [drafts, setDrafts] = useState<Record<string, TextCellChange>>({});
  const [state, setState] = useState<SaveState>(() => {
    try {
      const saved = JSON.parse(readLocalStorage(storageKey) ?? "null") as {
        batchId?: unknown;
      } | null;
      return typeof saved?.batchId === "string" &&
        /^[a-f0-9-]{36}$/.test(saved.batchId)
        ? { kind: "pending", batchId: saved.batchId }
        : { kind: "idle" };
    } catch {
      return { kind: "idle" };
    }
  });
  const request = useRef<SubmitCellChanges | null>(null);
  // Continue split batches only after an explicit Save action, never on typing.
  const [saveRequested, setSaveRequested] = useState(false);
  const submitting = useRef(false);
  const confirmedChanges = useRef<TextCellChange[]>([]);
  const savedCallback = useRef(onSaved);
  const completedCallback = useRef(onCompleted);
  const lastCompletedBatch = useRef<string | null>(null);
  useEffect(() => {
    savedCallback.current = onSaved;
    completedCallback.current = onCompleted;
  }, [onSaved, onCompleted]);
  const requestBusy =
    state.kind === "sending" ||
    state.kind === "pending" ||
    state.kind === "refreshing";
  const busy = requestBusy || saveRequested;
  const editingBlocked =
    query.isFetching ||
    query.isError ||
    busy ||
    Boolean(state.batchId) ||
    Boolean(state.failedBatch) ||
    (state.kind === "saved" && Object.keys(drafts).length > 0);
  const updateDraft = useCallback(
    (change: TextCellChange) => {
      const context = query.data;
      if (!context) return;
      setDrafts((previous) =>
        updateCellDraft(
          previous,
          change,
          cellEditValue(context, change.row, change.column),
        ),
      );
      setState((previous) =>
        previous.kind === "saved" ||
        (previous.kind === "error" &&
          !previous.batchId &&
          !previous.failedBatch)
          ? { kind: "idle" }
          : previous,
      );
    },
    [query.data],
  );
  const save = useCallback(async () => {
    if (
      !query.data ||
      query.isFetching ||
      query.isError ||
      requestBusy ||
      submitting.current ||
      (state.failedBatch && (!state.reviewed || state.structuralConflict))
    )
      return;
    const changes = Object.values(drafts);
    if (!changes.length && !request.current) return;
    const payload =
      request.current ?? createCellChangeBatch(changes, query.data.revision);
    if (!payload) {
      setState({
        kind: "error",
        message:
          "Nội dung ô vượt giới hạn cho một lượt lưu. Hãy rút gọn hoặc chia nhỏ nội dung.",
      });
      return;
    }
    request.current = payload;
    setSaveRequested(true);
    submitting.current = true;
    setState({
      kind: "sending",
      batchId: payload.batchId,
      submittedCount: payload.changes.length,
    });
    writeLocalStorage(storageKey, JSON.stringify({ batchId: payload.batchId }));
    try {
      await submitCellChanges(viewId, payload);
      setState({
        kind: "pending",
        message: "Đang chờ lưu…",
        batchId: payload.batchId,
        submittedCount: payload.changes.length,
      });
    } catch (error) {
      setSaveRequested(false);
      const rejected =
        error instanceof CellEditError &&
        error.status !== undefined &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408;
      if (rejected) {
        request.current = null;
        writeLocalStorage(storageKey, "null");
      }
      setState({
        kind: "error",
        ...(rejected
          ? { failedBatch: error.status === 401 || error.status === 403 }
          : {
              batchId: payload.batchId,
              submittedCount: payload.changes.length,
            }),
        message:
          error instanceof Error ? error.message : "Chưa thể gửi thay đổi.",
      });
    } finally {
      submitting.current = false;
    }
  }, [
    viewId,
    query.data,
    query.isFetching,
    query.isError,
    requestBusy,
    drafts,
    storageKey,
    state.failedBatch,
    state.reviewed,
    state.structuralConflict,
  ]);

  useEffect(() => {
    if (saveRequested && state.kind === "idle" && Object.keys(drafts).length)
      void save();
  }, [saveRequested, state.kind, drafts, save]);

  useEffect(() => {
    if (!state.batchId || state.failedBatch) return;
    let cancelled = false,
      inFlight = false,
      finished = false,
      nextDelay = 2000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const status = await getCellChangeStatus(viewId, state.batchId!);
        if (cancelled) return;
        if (status.status === "error") {
          setSaveRequested(false);
          finished = true;
          const recovered =
            !Object.keys(drafts).length && Boolean(status.changes?.length);
          if (recovered)
            setDrafts(
              Object.fromEntries(
                status.changes!.map((change) => [
                  `${change.row}:${change.column}`,
                  change,
                ]),
              ),
            );
          request.current = null;
          writeLocalStorage(storageKey, "null");
          setState({
            kind: "error",
            failedBatch: true,
            recovered,
            structuralConflict: recovered,
            message:
              status.message ??
              "Chưa lưu được. Hãy kiểm tra bản mới trước khi thử lại.",
          });
          return;
        }
        if (status.status === "pending")
          nextDelay = Math.max(
            2000,
            Math.min(15000, (status.retryAfterSeconds ?? 2) * 1000),
          );
        if (status.status === "applied") {
          finished = true;
          setState({
            kind: "refreshing",
            batchId: status.batchId,
            submittedCount: state.submittedCount,
            message: "Đã ghi vào Google Sheets. Đang tải bản mới…",
          });
          confirmedChanges.current = request.current?.changes ?? [];
          request.current = null;
          writeLocalStorage(storageKey, "null");
          savedCallback.current();
          const remaining = removeConfirmedChanges(
            drafts,
            confirmedChanges.current,
          );
          // A successful write is distinct from refreshing its display. Notify
          // once after the final batch, even if fetching the new grid fails.
          if (
            !Object.keys(remaining).length &&
            lastCompletedBatch.current !== status.batchId
          ) {
            lastCompletedBatch.current = status.batchId;
            completedCallback.current?.();
          }
          try {
            const context = await getCellEditContext(viewId);
            if (cancelled) return;
            queryClient.setQueryData(
              ["view-edit-context", viewId, session?.user.id ?? "anonymous"],
              context,
            );
            confirmedChanges.current = [];
            const shifted =
              Object.keys(remaining).length > 0 &&
              !sameEditableCoordinates(
                query.data?.grid.gridLayout,
                context.grid.gridLayout,
              );
            if (shifted || !Object.keys(remaining).length)
              setSaveRequested(false);
            setDrafts(remaining);
            setState(
              shifted
                ? {
                    kind: "error",
                    failedBatch: true,
                    recovered: true,
                    structuralConflict: true,
                    message:
                      "Nhóm trước đã lưu, nhưng vị trí ô đã thay đổi. Nội dung chưa gửi được giữ bên dưới để bạn chọn lại đúng ô.",
                  }
                : Object.keys(remaining).length
                  ? {
                      kind: "idle",
                      message: saveRequested
                        ? "Đang lưu các ô còn lại…"
                        : "Còn thay đổi chưa lưu.",
                    }
                  : { kind: "saved", message: "Đã lưu vào Google Sheets." },
            );
          } catch {
            setSaveRequested(false);
            if (!cancelled)
              setState({
                kind: "saved",
                submittedCount: confirmedChanges.current.length,
                message:
                  "Đã lưu vào Google Sheets. Chưa tải được bản mới; hãy tải lại trước khi sửa tiếp.",
              });
          }
        }
      } catch {
        // A failed status request is not evidence that the write failed; back off without resubmitting.
        nextDelay = Math.min(30000, nextDelay * 2);
      } finally {
        inFlight = false;
        if (!cancelled && !finished)
          timer = setTimeout(() => void check(), nextDelay);
      }
    };
    void check();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [
    state.batchId,
    state.failedBatch,
    state.submittedCount,
    saveRequested,
    viewId,
    storageKey,
    queryClient,
    session?.user.id,
    drafts,
    query.data,
  ]);

  useEffect(() => {
    if (!Object.keys(drafts).length && !busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [drafts, busy, state.kind]);
  async function reloadAfterConflict() {
    setSaveRequested(false);
    const previous = query.data?.grid.gridLayout;
    const result = await query.refetch();
    if (result.data && !result.isError) {
      request.current = null;
      if (state.kind === "saved") {
        const remaining = removeConfirmedChanges(
          drafts,
          confirmedChanges.current,
        );
        confirmedChanges.current = [];
        setDrafts(remaining);
        const shifted =
          Object.keys(remaining).length > 0 &&
          !sameEditableCoordinates(previous, result.data.grid.gridLayout);
        setState(
          shifted
            ? {
                kind: "error",
                failedBatch: true,
                recovered: true,
                structuralConflict: true,
                message:
                  "Vị trí ô đã đổi. Hãy đối chiếu nội dung chưa gửi và chọn lại ô.",
              }
            : Object.keys(remaining).length
              ? { kind: "idle" }
              : { kind: "saved", message: "Đã lưu và tải bản mới." },
        );
        return;
      }
      const structuralConflict =
        state.recovered ||
        !sameEditableCoordinates(previous, result.data.grid.gridLayout);
      setState({
        kind: "error",
        failedBatch: true,
        reviewed: true,
        structuralConflict,
        recovered: state.recovered,
        message: structuralConflict
          ? "Vị trí ô hoặc ô gộp đã thay đổi. Hãy sao chép nội dung đang sửa bên dưới rồi bỏ bản sửa cũ; chọn lại ô trước khi áp dụng."
          : "Đã tải bản mới. Đối chiếu nội dung bên dưới trước khi chọn lưu lại.",
      });
    }
  }
  function discardDrafts() {
    if (busy) return;
    setSaveRequested(false);
    request.current = null;
    confirmedChanges.current = [];
    setDrafts({});
    setState({ kind: "idle" });
    writeLocalStorage(storageKey, "null");
  }
  return {
    query,
    drafts,
    state,
    busy,
    editingBlocked,
    unsentCount: Math.max(
      0,
      Object.keys(drafts).length - (state.submittedCount ?? 0),
    ),
    updateDraft,
    save,
    reloadAfterConflict,
    discardDrafts,
  };
}
