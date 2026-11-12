import type { ThemePreset } from "@/src/types/view";
import { VIEW_THEMES } from "@/src/lib/view-themes";
import gridStyles from "@/src/components/viewer/grid-table.module.css";

type ThemeEditorProps = {
  value: ThemePreset;
  onChange: (value: ThemePreset) => void;
};

export default function ThemeEditor({ value, onChange }: ThemeEditorProps) {
  return (
    <fieldset>
      <legend className="ui-field-label">Giao diện bảng</legend>
      <p className="mb-4 text-xs leading-6 text-muted">
        Bốn giao diện cùng giữ bố cục ô. Bạn có thể quay về Original bất cứ lúc
        nào.
      </p>
      <div className="ui-theme-options">
        {VIEW_THEMES.map((preset) => (
          <label
            className="ui-theme-option"
            data-selected={value === preset.value}
            key={preset.value}
          >
            <span
              className={`${gridStyles.surface} ${gridStyles.swatch}`}
              data-theme={preset.value}
              aria-hidden="true"
            >
              {Array.from({ length: 6 }, (_, index) => (
                <span key={index} />
              ))}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-ink">
                {preset.label}
              </span>
              <span className="mt-1 block text-xs leading-5 text-muted">
                {preset.description}
              </span>
            </span>
            <input
              checked={value === preset.value}
              name="themePreset"
              onChange={() => onChange(preset.value)}
              type="radio"
              value={preset.value}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
