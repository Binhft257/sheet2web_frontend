import { appPath } from "@/src/lib/app-path";
import type { ViewShareToken } from "@/src/types/view";

/** Older servers returned masked tokens inside URLs; those links cannot grant access. */
export function getUsableShareTokenUrl(token: ViewShareToken, slug: string) {
  if (token.canCopy === false) return "";
  const url = token.url || token.shareUrl;
  if (url) {
    try {
      const value = new URL(url, "https://sheet2web.invalid").searchParams.get(
        "shareToken",
      );
      if (
        value === "masked" ||
        value?.includes("...") ||
        value?.includes("…")
      ) {
        return "";
      }
      return appPath(url);
    } catch {
      return "";
    }
  }
  if (token.token) {
    return appPath(`/v/${slug}?shareToken=${encodeURIComponent(token.token)}`);
  }
  return "";
}
