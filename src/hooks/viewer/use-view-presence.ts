"use client";
import { useEffect, useState } from "react";
import { appPath } from "@/src/lib/app-path";

export function useViewPresence(
  slug: string,
  enabled: boolean,
  visible: boolean,
  shareToken?: string,
  embed = false,
  onSyncFinished?: () => void,
) {
  const [state, setState] = useState<{ slug: string; count: number } | null>(
    null,
  );
  useEffect(() => {
    if (!enabled) return;
    const sessionId = crypto.randomUUID();
    const query = new URLSearchParams({
      ...(shareToken ? { shareToken } : {}),
      ...(embed ? { embed: "1" } : {}),
    });
    const url = `${appPath(`/api/v/${encodeURIComponent(slug)}/presence`)}?${query}`;
    let cancelled = false;
    let flight = false;
    let syncPending = false;
    let controller: AbortController | null = null;
    const send = async (active: boolean) => {
      if (flight || cancelled) return;
      flight = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 10_000);
      try {
        const result = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, active }),
          signal: controller.signal,
          cache: "no-store",
        });
        if (!result.ok) {
          if (!cancelled) setState(null);
          return;
        }
        const data = (await result.json()) as {
          viewerCount: number;
          syncPending?: boolean;
        };
        if (
          !cancelled &&
          Number.isInteger(data.viewerCount) &&
          data.viewerCount >= 0
        )
          setState({ slug, count: data.viewerCount });
        if (!cancelled && syncPending && !data.syncPending) onSyncFinished?.();
        syncPending = Boolean(data.syncPending);
      } catch {
        if (!cancelled) setState(null);
      } finally {
        clearTimeout(timeout);
        flight = false;
      }
    };
    const leave = () => {
      const body = JSON.stringify({ sessionId, active: false });
      void fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => undefined);
    };
    if (visible) void send(true);
    const timer = visible ? setInterval(() => void send(true), 30_000) : null;
    window.addEventListener("pagehide", leave);
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      controller?.abort();
      window.removeEventListener("pagehide", leave);
      if (visible) leave();
    };
  }, [slug, enabled, visible, shareToken, embed, onSyncFinished]);
  return enabled && visible && state?.slug === slug ? state.count : undefined;
}
