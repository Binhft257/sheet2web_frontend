"use client";

import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { getViewBySlug } from "@/src/services/view.service";

export function usePublishedView(slug: string, shareToken?: string) {
  const { data: session, status } = useSession();
  return useQuery({
    queryKey: [
      "published-view",
      slug,
      shareToken ?? "",
      session?.user.id ?? "anonymous",
    ],
    queryFn: () => getViewBySlug(slug, shareToken),
    enabled: Boolean(slug) && status !== "loading",
    retry: false,
    staleTime: 30_000,
  });
}
