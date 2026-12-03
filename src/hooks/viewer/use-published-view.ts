"use client";

import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getViewBySlug } from "@/src/services/view.service";
import type { PublishedView } from "@/src/types/view";

export function usePublishedView(
  slug: string,
  shareToken?: string,
  embed = false,
) {
  const { data: session, status } = useSession();
  const queryClient = useQueryClient();
  const queryKey = [
    "published-view",
    slug,
    shareToken ?? "",
    embed ? "embed" : (session?.user.id ?? "anonymous"),
  ];
  return useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      try {
        return await getViewBySlug(slug, shareToken, {
          embed,
          signal,
          previous: queryClient.getQueryData<PublishedView>(queryKey),
        });
      } catch (error) {
        // Never validate stale private data again after access was revoked.
        const previous = queryClient.getQueryData<PublishedView>(queryKey);
        if (
          previous &&
          error &&
          typeof error === "object" &&
          "status" in error &&
          [401, 403, 404, 409].includes(Number(error.status))
        )
          queryClient.setQueryData(queryKey, { ...previous, etag: undefined });
        throw error;
      }
    },
    enabled: Boolean(slug) && status !== "loading",
    retry: false,
    staleTime: 30_000,
    refetchOnReconnect: () =>
      typeof document !== "undefined" && document.visibilityState === "visible",
  });
}
