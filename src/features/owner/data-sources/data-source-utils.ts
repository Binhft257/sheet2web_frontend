import type { DataSource } from "@/src/types/data-source";

export function getDataSourceUrl(
  dataSource?: Pick<DataSource, "sourceUrl" | "spreadsheetId"> | null,
) {
  const sourceUrl = dataSource?.sourceUrl?.trim();
  if (sourceUrl) return sourceUrl;

  const spreadsheetId = dataSource?.spreadsheetId?.trim();
  return spreadsheetId
    ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    : "";
}

/** Only navigate to a canonical Google Sheets document, never an arbitrary stored URL. */
export function getDataSourceLink(
  dataSource: Pick<DataSource, "sourceUrl" | "spreadsheetId">,
): string | null {
  try {
    const url = new URL(getDataSourceUrl(dataSource));
    if (
      url.protocol !== "https:" ||
      url.hostname !== "docs.google.com" ||
      url.port ||
      url.username ||
      url.password
    )
      return null;
    const id = url.pathname.match(/^\/spreadsheets\/d\/([\w-]+)(?:\/|$)/)?.[1];
    if (!id) return null;
    return `https://docs.google.com/spreadsheets/d/${id}/edit${/^#gid=\d+$/.test(url.hash) ? url.hash : ""}`;
  } catch {
    return null;
  }
}
