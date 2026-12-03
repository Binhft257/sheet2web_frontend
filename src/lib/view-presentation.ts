import { isThemePreset } from "@/src/lib/view-themes";
import type { ThemePreset } from "@/src/types/view";

export const VIEW_REFRESH_SECONDS = [10, 30, 60, 120] as const;
export type ViewPresentation = {
  refresh?: number;
  hideBar?: boolean;
  theme?: ThemePreset;
};
export type ViewPresentationQuery = {
  refresh?: string | string[];
  type?: string | string[];
  bar?: string | string[];
  theme?: string | string[];
  shareToken?: string;
  sizing?: string | string[];
};

export function parseViewPresentation(
  query: ViewPresentationQuery,
): ViewPresentation {
  const legacy =
    typeof query.type === "string"
      ? query.type.match(/^(10|30|60|120)second$/)?.[1]
      : undefined;
  const candidate = query.refresh !== undefined ? query.refresh : legacy;
  const refresh =
    typeof candidate === "string" && /^(10|30|60|120)$/.test(candidate)
      ? Number(candidate)
      : undefined;
  return {
    refresh,
    hideBar: query.bar === "none",
    theme: isThemePreset(query.theme) ? query.theme : undefined,
  };
}

export function buildViewShareUrl(
  url: string,
  options: ViewPresentation,
  embed = false,
): string {
  const absolute = new URL(url);
  if (
    !["http:", "https:"].includes(absolute.protocol) ||
    absolute.username ||
    absolute.password
  )
    throw new Error("Invalid view URL");
  if (embed && !absolute.pathname.endsWith("/embed"))
    absolute.pathname = `${absolute.pathname.replace(/\/$/, "")}/embed`;
  absolute.searchParams.delete("type");
  if (
    options.refresh &&
    VIEW_REFRESH_SECONDS.some((value) => value === options.refresh)
  )
    absolute.searchParams.set("refresh", String(options.refresh));
  else absolute.searchParams.delete("refresh");
  if (options.hideBar) absolute.searchParams.set("bar", "none");
  else absolute.searchParams.set("bar", "full");
  if (options.theme) absolute.searchParams.set("theme", options.theme);
  else absolute.searchParams.delete("theme");
  return absolute.toString();
}

export type ViewEmbedOptions =
  | { mode: "auto"; maxHeight?: number }
  | { mode: "fixed"; width?: number | "100%"; height?: number };

export const EMBED_DEFAULT_MAX_HEIGHT = 800;
export const EMBED_MAX_HEIGHT = 4000;
export const EMBED_MAX_WIDTH = 10000;

export function buildViewEmbedCode(
  url: string,
  name: string,
  options: ViewEmbedOptions = { mode: "auto" },
): string {
  if (options.mode !== "auto" && options.mode !== "fixed")
    throw new Error("Invalid embed mode");
  const source = new URL(url);
  if (/\/v\/[^/]+\/?$/.test(source.pathname))
    source.pathname = `${source.pathname.replace(/\/$/, "")}/embed`;
  if (
    !["http:", "https:"].includes(source.protocol) ||
    source.username ||
    source.password
  )
    throw new Error("Invalid embed URL");
  const dimension = (value: number, max: number) => {
    if (!Number.isInteger(value) || value < 100 || value > max)
      throw new Error("Invalid embed size");
    return value;
  };
  const escape = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  const automatic = options.mode === "auto";
  const width =
    options.mode === "fixed" &&
    options.width !== undefined &&
    options.width !== "100%"
      ? dimension(options.width, EMBED_MAX_WIDTH)
      : "100%";
  const maxHeight = automatic
    ? dimension(options.maxHeight ?? EMBED_DEFAULT_MAX_HEIGHT, EMBED_MAX_HEIGHT)
    : 0;
  const height =
    options.mode === "fixed"
      ? dimension(options.height ?? 600, EMBED_MAX_HEIGHT)
      : Math.min(400, maxHeight);
  if (automatic) source.searchParams.set("sizing", "auto");
  else source.searchParams.delete("sizing");
  const frame = `<iframe src="${escape(source.toString())}" title="${escape(name)}" width="${width}" height="${height}"${automatic ? ` data-sheet2web-frame data-max-height="${maxHeight}"` : ""} loading="lazy" style="display:block;max-width:100%;border:0" referrerpolicy="no-referrer"></iframe>`;
  if (!automatic) return frame;
  const script = new URL(source.toString());
  script.pathname = script.pathname.replace(
    /\/v\/[^/]+\/embed\/?$/,
    "/embed.js",
  );
  if (!script.pathname.endsWith("/embed.js"))
    throw new Error("Invalid embed route");
  script.search = "";
  script.hash = "";
  return `<div data-sheet2web-embed style="width:100%;max-width:100%">${frame}</div><script async src="${escape(script.toString())}"></script>`;
}
