"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useView } from "@/src/hooks/owner/use-views";
import useGoogleConnections from "@/src/hooks/owner/use-google-connections";
import useGoogleConnectionPopup from "@/src/hooks/owner/use-google-connection-popup";
import { getGoogleConnections } from "@/src/services/google-connection.service";
import { updateDataSource } from "@/src/services/data-source.service";
import { getErrorMessage } from "@/src/features/owner/views/view-utils";

/** Attach Google access to the source without leaving the permission form. */
export default function useViewEditingConnection(viewId: string | null) {
  const queryClient = useQueryClient();
  const view = useView(viewId);
  const connections = useGoogleConnections();
  const popup = useGoogleConnectionPopup();
  const [accountId, setAccountId] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const accounts =
    connections.data?.items.filter(
      (account) => account.connected && account.canWrite,
    ) ?? [];
  const source = view.data?.dataSource;
  const ready = accounts.some(
    (account) => account.id === source?.googleConnectionId,
  );
  const loading = view.isPending || connections.isPending;
  const configured = connections.data?.configured === true;

  async function ensureReady(): Promise<boolean> {
    if (ready) return true;
    if (active.current) return false;
    setError(null);
    if (!source?.id || loading || view.isError || connections.isError) {
      setError("Chưa tải được kết nối. Vui lòng thử lại.");
      void view.refetch();
      void connections.refetch();
      return false;
    }
    if (!configured) {
      setError("Kết nối Google chưa được cấu hình.");
      return false;
    }
    active.current = true;
    setIsPending(true);
    try {
      const connectionId = accountId || (await popup.connect());
      if (!connectionId || !mounted.current) return false;
      // Recheck granted scopes after consent; read-only access cannot enable editing.
      const current = await getGoogleConnections();
      if (!mounted.current) return false;
      if (
        !current.items.some(
          (item) => item.id === connectionId && item.connected && item.canWrite,
        )
      ) {
        throw new Error("Hãy cấp quyền chỉnh sửa Google Sheets khi kết nối.");
      }
      await updateDataSource(source.id, { googleConnectionId: connectionId });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["views"] }),
        queryClient.invalidateQueries({ queryKey: ["data-sources"] }),
        queryClient.invalidateQueries({
          queryKey: ["data-source-sheets", source.id],
        }),
        queryClient.invalidateQueries({ queryKey: ["published-view"] }),
        queryClient.invalidateQueries({ queryKey: ["google-connections"] }),
      ]);
      return mounted.current;
    } catch (cause) {
      if (mounted.current)
        setError(getErrorMessage(cause, "Không thể kết nối nguồn với Google."));
      return false;
    } finally {
      active.current = false;
      if (mounted.current) setIsPending(false);
    }
  }

  return {
    ready,
    loading,
    configured,
    accounts,
    accountId,
    setAccountId,
    isPending,
    ensureReady,
    cancel: popup.cancel,
    canCancel: popup.isPending,
    error: error ?? popup.error,
    queryError: view.isError || connections.isError,
    retry: () => {
      void view.refetch();
      void connections.refetch();
    },
  };
}
