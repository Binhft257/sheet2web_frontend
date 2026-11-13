"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  authorizeGooglePopup,
  getGoogleConnections,
} from "@/src/services/google-connection.service";

type ConnectionResult = {
  type: string;
  channel: string;
  status: "connected" | "cancelled" | "failed";
  connectionId?: string;
};

/** Keep the current form mounted while Google handles account selection/consent. */
export default function useGoogleConnectionPopup() {
  const queryClient = useQueryClient();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = useRef(false);
  const cancel = useRef<(() => void) | null>(null);
  useEffect(() => () => cancel.current?.(), []);

  const connect = useCallback(async (): Promise<string | null> => {
    if (active.current) return null;
    setError(null);
    const popup = window.open(
      "about:blank",
      "_blank",
      "popup,width=520,height=700",
    );
    if (!popup) {
      setError("Hãy cho phép cửa sổ bật lên để kết nối Google.");
      return null;
    }
    active.current = true;
    setIsPending(true);
    let mounted = true;
    let cleanup = () => {};
    cancel.current = () => {
      mounted = false;
      cleanup();
      popup.close();
    };
    try {
      const authorization = await authorizeGooglePopup();
      if (!mounted) return null;
      const result = await new Promise<ConnectionResult | null>((resolve) => {
        let settled = false;
        const broadcast =
          typeof BroadcastChannel === "undefined"
            ? null
            : new BroadcastChannel(authorization.channel);
        function finish(value: ConnectionResult | null) {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(value);
        }
        function receive(value: unknown) {
          if (!value || typeof value !== "object") return;
          const message = value as ConnectionResult;
          if (
            message.type !== "sheet2web-google-connection" ||
            message.channel !== authorization.channel ||
            !["connected", "cancelled", "failed"].includes(message.status)
          )
            return;
          finish(message);
        }
        function onMessage(event: MessageEvent) {
          if (event.origin === window.location.origin && event.source === popup)
            receive(event.data);
        }
        window.addEventListener("message", onMessage);
        if (broadcast) broadcast.onmessage = (event) => receive(event.data);
        // A completion message arrives before the callback closes its window.
        // With COOP, `closed` can be true while consent is still open.
        const closed = broadcast
          ? undefined
          : window.setInterval(() => {
              if (popup.closed) finish(null);
            }, 750);
        const timeout = window.setTimeout(() => finish(null), 600_000);
        cleanup = () => {
          window.removeEventListener("message", onMessage);
          broadcast?.close();
          window.clearInterval(closed);
          window.clearTimeout(timeout);
        };
        cancel.current = () => {
          mounted = false;
          finish(null);
          popup.close();
        };
        popup.location.replace(authorization.url);
      });
      if (!mounted) return null;
      if (result?.status !== "connected") {
        if (result?.status === "failed")
          setError("Không thể kết nối Google. Hãy thử lại.");
        return null;
      }
      const accounts = await getGoogleConnections();
      await queryClient.invalidateQueries({ queryKey: ["google-connections"] });
      if (!mounted) return null;
      const account = accounts.items.find(
        (item) => item.id === result.connectionId,
      );
      if (!account)
        throw new Error("Không tìm thấy tài khoản vừa kết nối. Hãy thử lại.");
      return account.id;
    } catch (cause) {
      if (mounted)
        setError(
          cause instanceof Error ? cause.message : "Không thể kết nối Google.",
        );
      return null;
    } finally {
      cleanup();
      popup.close();
      active.current = false;
      cancel.current = null;
      if (mounted) setIsPending(false);
    }
  }, [queryClient]);

  const cancelConnection = useCallback(() => {
    cancel.current?.();
    setIsPending(false);
  }, []);
  return { connect, cancel: cancelConnection, isPending, error };
}
