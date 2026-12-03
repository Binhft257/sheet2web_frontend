"use client";
import { useId, useState } from "react";
import { SharedButton } from "@/src/components/share";
import { CopyIcon } from "@/src/components/common/icons";
import { VIEW_THEMES } from "@/src/lib/view-themes";
import {
  VIEW_REFRESH_SECONDS,
  buildViewShareUrl,
  buildViewEmbedCode,
  type ViewPresentation,
  type ViewEmbedOptions,
  EMBED_DEFAULT_MAX_HEIGHT,
  EMBED_MAX_HEIGHT,
  EMBED_MAX_WIDTH,
} from "@/src/lib/view-presentation";
import { appPath } from "@/src/lib/app-path";
import type { ThemePreset } from "@/src/types/view";
import styles from "./view-share-options.module.css";

export type ShareFeedback = { type: "success" | "error"; message: string };

export default function ViewShareOptions({
  url,
  name,
  isPublic,
  allowThemeSwitch,
  initialPresentation = {},
  onToast,
}: {
  url: string;
  name: string;
  isPublic: boolean;
  allowThemeSwitch: boolean;
  initialPresentation?: ViewPresentation;
  onToast: (toast: ShareFeedback) => void;
}) {
  const id = useId();
  const [theme, setTheme] = useState<ThemePreset | "">(
    initialPresentation.theme ?? "",
  );
  const [refresh, setRefresh] = useState(initialPresentation.refresh ?? 60);
  const [hideBar, setHideBar] = useState(initialPresentation.hideBar ?? true);
  const [output, setOutput] = useState<string | null>(null);
  const [embedMode, setEmbedMode] = useState<"auto" | "fixed">("auto");
  const [maxHeight, setMaxHeight] = useState(String(EMBED_DEFAULT_MAX_HEIGHT));
  const [width, setWidth] = useState("100%");
  const [height, setHeight] = useState("600");
  const validDimension = (value: string, max: number) =>
    /^\d+$/.test(value) && Number(value) >= 100 && Number(value) <= max;
  const maxHeightInvalid = !validDimension(maxHeight, EMBED_MAX_HEIGHT);
  const widthInvalid =
    width !== "100%" && !validDimension(width, EMBED_MAX_WIDTH);
  const heightInvalid = !validDimension(height, EMBED_MAX_HEIGHT);
  const embedInvalid =
    embedMode === "auto" ? maxHeightInvalid : widthInvalid || heightInvalid;
  const options = {
    theme: allowThemeSwitch && theme ? theme : undefined,
    refresh: refresh || undefined,
    hideBar,
  };
  const copy = async (embed: boolean) => {
    try {
      const absoluteUrl = new URL(
        appPath(url),
        window.location.origin,
      ).toString();
      const link = buildViewShareUrl(absoluteUrl, options, embed);
      const embedOptions: ViewEmbedOptions =
        embedMode === "auto"
          ? { mode: "auto", maxHeight: Number(maxHeight) }
          : {
              mode: "fixed",
              width: width === "100%" ? "100%" : Number(width),
              height: Number(height),
            };
      const text = embed ? buildViewEmbedCode(link, name, embedOptions) : link;
      setOutput(text);
      await navigator.clipboard.writeText(text);
      onToast({
        type: "success",
        message: embed ? "Đã sao chép mã nhúng." : "Đã sao chép link.",
      });
    } catch {
      onToast({
        type: "error",
        message:
          "Không thể sao chép. Bạn có thể chọn và sao chép nội dung bên dưới.",
      });
    }
  };
  return (
    <div className={styles.body}>
      <div className={styles.fields}>
        <div>
          <label className="ui-field-label" htmlFor={`${id}-theme`}>
            Giao diện
          </label>
          <select
            className="ui-form-control"
            id={`${id}-theme`}
            disabled={!allowThemeSwitch}
            value={theme}
            onChange={(event) => {
              setTheme(event.target.value as ThemePreset | "");
              setOutput(null);
            }}
          >
            <option value="">Theo cấu hình trang</option>
            {VIEW_THEMES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="ui-field-label" htmlFor={`${id}-refresh`}>
            Tự động tải
          </label>
          <select
            className="ui-form-control"
            id={`${id}-refresh`}
            value={refresh}
            onChange={(event) => {
              setRefresh(Number(event.target.value));
              setOutput(null);
            }}
          >
            <option value={0}>Theo trình duyệt người xem</option>
            {VIEW_REFRESH_SECONDS.map((value) => (
              <option key={value} value={value}>
                {value} giây
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={hideBar}
          onChange={(event) => {
            setHideBar(event.target.checked);
            setOutput(null);
          }}
        />
        Chỉ hiển thị bảng
      </label>
      {isPublic ? (
        <fieldset className={styles.embedSize}>
          <legend>Mã nhúng</legend>
          <div>
            <label className="ui-field-label" htmlFor={`${id}-embed-mode`}>
              Kích thước
            </label>
            <select
              id={`${id}-embed-mode`}
              className="ui-form-control"
              value={embedMode}
              onChange={(event) => {
                setEmbedMode(event.target.value as "auto" | "fixed");
                setOutput(null);
              }}
            >
              <option value="auto">Tự động vừa bảng</option>
              <option value="fixed">Cố định (chỉ iframe)</option>
            </select>
          </div>
          {embedMode === "auto" ? (
            <div>
              <label className="ui-field-label" htmlFor={`${id}-max-height`}>
                Chiều cao tối đa (px)
              </label>
              <input
                className="ui-form-control"
                id={`${id}-max-height`}
                type="number"
                min={100}
                max={EMBED_MAX_HEIGHT}
                value={maxHeight}
                aria-invalid={maxHeightInvalid}
                aria-describedby={
                  maxHeightInvalid ? `${id}-size-error` : undefined
                }
                onChange={(event) => {
                  setMaxHeight(event.target.value);
                  setOutput(null);
                }}
              />
              <p className="ui-field-help">
                Tự co giãn; vượt giới hạn thì cuộn.
              </p>
            </div>
          ) : (
            <div className={styles.fields}>
              <div>
                <label className="ui-field-label" htmlFor={`${id}-embed-width`}>
                  Chiều rộng (px hoặc 100%)
                </label>
                <input
                  className="ui-form-control"
                  id={`${id}-embed-width`}
                  value={width}
                  aria-invalid={widthInvalid}
                  aria-describedby={
                    widthInvalid ? `${id}-size-error` : undefined
                  }
                  onChange={(event) => {
                    setWidth(event.target.value);
                    setOutput(null);
                  }}
                />
              </div>
              <div>
                <label
                  className="ui-field-label"
                  htmlFor={`${id}-embed-height`}
                >
                  Chiều cao (px)
                </label>
                <input
                  className="ui-form-control"
                  id={`${id}-embed-height`}
                  type="number"
                  min={100}
                  max={EMBED_MAX_HEIGHT}
                  value={height}
                  aria-invalid={heightInvalid}
                  aria-describedby={
                    heightInvalid ? `${id}-size-error` : undefined
                  }
                  onChange={(event) => {
                    setHeight(event.target.value);
                    setOutput(null);
                  }}
                />
              </div>
            </div>
          )}
          {embedInvalid ? (
            <p className="ui-field-error" id={`${id}-size-error`} role="alert">
              Chiều cao từ 100–4000 px; chiều rộng từ 100–10000 px hoặc 100%.
            </p>
          ) : null}
        </fieldset>
      ) : null}
      <div className={styles.actions}>
        <SharedButton
          variant="outlined"
          size="sm"
          onClick={() => void copy(false)}
        >
          <CopyIcon />
          Sao chép link
        </SharedButton>
        {isPublic ? (
          <SharedButton
            variant="outlined"
            size="sm"
            onClick={() => void copy(true)}
            disabled={embedInvalid}
          >
            Sao chép mã nhúng
          </SharedButton>
        ) : null}
      </div>
      {output ? (
        <textarea
          className={`ui-form-control ${styles.output}`}
          aria-label="Link hoặc mã nhúng đã tạo"
          readOnly
          value={output}
          onFocus={(event) => event.target.select()}
          rows={3}
        />
      ) : null}
    </div>
  );
}
