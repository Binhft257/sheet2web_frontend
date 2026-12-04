"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState, type FormEvent } from "react";
import useViewEditingConnection from "./use-view-editing-connection";
import {
  addViewPermissionByEmail,
  createShareToken,
  getShareTokens,
  getViewPermissions,
  removeViewPermission,
  updateViewPermission,
  revokeShareToken,
} from "@/src/services/view.service";
import { getUsableShareTokenUrl } from "@/src/lib/share-token-url";
import useConfirmDialog from "@/src/hooks/use-confirm-dialog";
import type { ViewShareToken } from "@/src/types/view";
import type {
  ViewSharingTarget,
  ViewToast,
} from "@/src/features/owner/views/types";
import {
  getAbsoluteUrl,
  getErrorMessage,
  isPublishedView,
  getPermissionUserEmail,
  toDateTimeLocalInputValue,
} from "@/src/features/owner/views/view-utils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function useViewSharing(
  view: ViewSharingTarget | null,
  onToast: (toast: ViewToast) => void,
) {
  const queryClient = useQueryClient();
  const confirmation = useConfirmDialog();
  const editingConnection = useViewEditingConnection(view?.id ?? null);
  const permissionBusy = useRef(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"viewer" | "editor">("viewer");
  const [editingRequested, setEditingRequested] = useState(false);
  const [tokenName, setTokenName] = useState("");
  const [tokenExpiresAt, setTokenExpiresAt] = useState("");
  const [createdTokenUrl, setCreatedTokenUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"permissions" | "tokens">(
    "permissions",
  );
  const minTokenExpiresAt = useMemo(
    () => toDateTimeLocalInputValue(new Date()),
    [],
  );

  const enabled = Boolean(view);
  const isPublished = view ? isPublishedView(view) : false;
  const isPrivate = view?.accessMode === "private";
  const permissionsQuery = useQuery({
    queryKey: ["views", "permissions", view?.id],
    queryFn: () => getViewPermissions(view?.id ?? ""),
    enabled: enabled && isPublished,
  });
  const shareTokensQuery = useQuery({
    queryKey: ["views", "share-tokens", view?.id],
    queryFn: () => getShareTokens(view?.id ?? ""),
    enabled: enabled && isPublished && isPrivate,
  });
  const addPermissionMutation = useMutation({
    mutationFn: ({
      email,
      role,
    }: {
      email: string;
      role: "viewer" | "editor";
    }) => addViewPermissionByEmail(view?.id ?? "", email, role),
    onSuccess: async (_, variables) => {
      setEmail("");
      onToast({
        type: "success",
        message:
          variables.role === "editor"
            ? "Đã cấp quyền sửa dữ liệu."
            : "Đã cấp quyền xem.",
      });
      await queryClient.invalidateQueries({
        queryKey: ["views", "permissions", view?.id],
      });
    },
    onError: (error) =>
      onToast({
        type: "error",
        message: getErrorMessage(error, "Không thể cấp quyền xem view."),
      }),
  });
  const updatePermissionMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: "viewer" | "editor" }) =>
      updateViewPermission(view?.id ?? "", id, role),
    onSuccess: async () => {
      onToast({ type: "success", message: "Đã cập nhật quyền truy cập." });
      await queryClient.invalidateQueries({
        queryKey: ["views", "permissions", view?.id],
      });
    },
    onError: (error) =>
      onToast({
        type: "error",
        message: getErrorMessage(error, "Không thể cập nhật quyền truy cập."),
      }),
  });
  const removePermissionMutation = useMutation({
    mutationFn: (permissionId: string) =>
      removeViewPermission(view?.id ?? "", permissionId),
    onSuccess: async () => {
      onToast({ type: "success", message: "Đã gỡ quyền xem view." });
      await queryClient.invalidateQueries({
        queryKey: ["views", "permissions", view?.id],
      });
    },
  });
  const createTokenMutation = useMutation({
    mutationFn: (expiresAt: string | null) =>
      createShareToken(view?.id ?? "", {
        name: tokenName.trim() || undefined,
        expiresAt,
      }),
    onSuccess: async (token) => {
      setTokenName("");
      setTokenExpiresAt("");
      setCreatedTokenUrl(getShareTokenUrl(token));
      onToast({ type: "success", message: "Đã tạo link chia sẻ." });
      await queryClient.invalidateQueries({
        queryKey: ["views", "share-tokens", view?.id],
      });
    },
    onError: (error) =>
      onToast({
        type: "error",
        message: getErrorMessage(error, "Không thể tạo link chia sẻ."),
      }),
  });
  const revokeTokenMutation = useMutation({
    mutationFn: (tokenId: string) => revokeShareToken(view?.id ?? "", tokenId),
    onSuccess: async () => {
      onToast({ type: "success", message: "Đã thu hồi link chia sẻ." });
      await queryClient.invalidateQueries({
        queryKey: ["views", "share-tokens", view?.id],
      });
    },
  });

  async function handleAddPermission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextEmail = email.trim();
    if (!nextEmail) {
      onToast({ type: "error", message: "Vui lòng nhập email." });
      return;
    }

    if (!EMAIL_PATTERN.test(nextEmail)) {
      onToast({ type: "error", message: "Email không hợp lệ." });
      return;
    }

    if (permissionBusy.current || editingConnection.isPending) return;
    permissionBusy.current = true;
    try {
      if (role === "editor" && !(await editingConnection.ensureReady())) return;
      await addPermissionMutation
        .mutateAsync({ email: nextEmail, role })
        .catch(() => undefined);
    } finally {
      permissionBusy.current = false;
    }
  }

  async function handleUpdatePermission(id: string, role: "viewer" | "editor") {
    if (permissionBusy.current || editingConnection.isPending) return;
    permissionBusy.current = true;
    try {
      if (role === "editor") setEditingRequested(true);
      if (role === "editor" && !(await editingConnection.ensureReady())) return;
      await updatePermissionMutation
        .mutateAsync({ id, role })
        .catch(() => undefined);
    } finally {
      permissionBusy.current = false;
    }
  }

  function getShareTokenUrl(token: ViewShareToken) {
    return getUsableShareTokenUrl(token, view?.slug ?? "");
  }

  async function handleCopyModalLink(url: string) {
    if (!url) {
      return;
    }

    try {
      await navigator.clipboard.writeText(getAbsoluteUrl(url));
      onToast({ type: "success", message: "Đã copy link." });
    } catch {
      onToast({ type: "error", message: "Không thể copy link." });
    }
  }

  function handleRemovePermission(permissionId: string) {
    const permission = permissionsQuery.data?.find(
      (item) => item.id === permissionId,
    );
    const viewer = permission
      ? getPermissionUserEmail(permission)
      : "người xem này";
    confirmation.requestConfirmation({
      title: "Gỡ quyền truy cập",
      message: `Bạn muốn gỡ quyền xem của ${viewer}? Người này sẽ không còn quyền truy cập được cấp trực tiếp. Các link truy cập riêng còn hiệu lực không bị thu hồi bởi thao tác này.`,
      confirmLabel: "Gỡ quyền",
      pendingLabel: "Đang gỡ quyền...",
      errorMessage: "Không thể gỡ quyền xem. Vui lòng thử lại.",
      onConfirm: () => removePermissionMutation.mutateAsync(permissionId),
    });
  }

  async function handleCreateToken(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const expiresAtInput = tokenExpiresAt.trim();
    let expiresAt: string | null = null;

    if (expiresAtInput) {
      const parsedExpiresAt = new Date(expiresAtInput);

      if (Number.isNaN(parsedExpiresAt.getTime())) {
        onToast({
          type: "error",
          message: "Thời gian hết hạn không hợp lệ.",
        });
        return;
      }

      if (parsedExpiresAt.getTime() <= Date.now()) {
        onToast({
          type: "error",
          message: "Thời gian hết hạn phải lớn hơn hiện tại.",
        });
        return;
      }

      expiresAt = parsedExpiresAt.toISOString();
    }

    // onError provides feedback; consume the rejection from the form submission.
    await createTokenMutation.mutateAsync(expiresAt).catch(() => undefined);
  }

  function handleRevokeToken(tokenId: string) {
    const token = shareTokensQuery.data?.find((item) => item.id === tokenId);
    confirmation.requestConfirmation({
      title: "Thu hồi link chia sẻ",
      message: `Bạn muốn thu hồi link “${token?.name || "Link chia sẻ"}”? Link này sẽ không còn cấp quyền truy cập. Những người được cấp quyền trực tiếp vẫn có thể xem trang.`,
      confirmLabel: "Thu hồi link",
      pendingLabel: "Đang thu hồi...",
      errorMessage: "Không thể thu hồi link chia sẻ. Vui lòng thử lại.",
      onConfirm: () => revokeTokenMutation.mutateAsync(tokenId),
    });
  }

  return {
    confirmationProps: confirmation.dialogProps,
    email,
    setEmail,
    role,
    setRole,
    editingConnection,
    editingRequested,
    notifyEditingConnected: () =>
      onToast({
        type: "success",
        message: "Đã kết nối Google cho nguồn dữ liệu.",
      }),
    updatePermission: handleUpdatePermission,
    updatingPermissionId: updatePermissionMutation.isPending
      ? updatePermissionMutation.variables?.id
      : null,
    tokenName,
    setTokenName,
    tokenExpiresAt,
    setTokenExpiresAt,
    createdTokenUrl,
    activeTab,
    setActiveTab,
    minTokenExpiresAt,
    isPublished,
    isPrivate,
    permissionsQuery,
    shareTokensQuery,
    addPermissionPending:
      addPermissionMutation.isPending || editingConnection.isPending,
    removePermissionPending: removePermissionMutation.isPending,
    createTokenPending: createTokenMutation.isPending,
    revokeTokenPending: revokeTokenMutation.isPending,
    handleAddPermission,
    handleRemovePermission,
    handleCreateToken,
    handleRevokeToken,
    getShareTokenUrl,
    handleCopyModalLink,
  };
}
export type ViewSharingState = ReturnType<typeof useViewSharing>;
