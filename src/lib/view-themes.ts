import type { ThemePreset, ViewJsonObject } from "@/src/types/view";

export const VIEW_THEME_PRESETS = [
  "original",
  "modern",
  "classic",
  "minimal",
] as const;

export const VIEW_THEMES: ReadonlyArray<{
  value: ThemePreset;
  label: string;
  description: string;
}> = [
  {
    value: "original",
    label: "Original (Bản gốc)",
    description: "Bố cục sheet, màu sắc trung tính.",
  },
  {
    value: "modern",
    label: "Modern",
    description: "Sáng, tinh tế với điểm nhấn xanh.",
  },
  {
    value: "classic",
    label: "Classic",
    description: "Bảng truyền thống, đường kẻ rõ ràng.",
  },
  {
    value: "minimal",
    label: "Minimal",
    description: "Ít đường kẻ, tập trung vào nội dung.",
  },
];

export function isThemePreset(value: unknown): value is ThemePreset {
  return VIEW_THEME_PRESETS.some((preset) => preset === value);
}

export function getThemePreset(
  themeOverrideJson: ViewJsonObject | null | undefined,
): ThemePreset {
  // Pages saved before Original existed retain their previous Modern fallback.
  return isThemePreset(themeOverrideJson?.preset)
    ? themeOverrideJson.preset
    : "modern";
}

export function getThemeLabel(preset: ThemePreset): string {
  return VIEW_THEMES.find((theme) => theme.value === preset)!.label;
}
