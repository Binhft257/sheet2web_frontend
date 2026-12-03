"use client";

import ShareOptions from "@/src/components/common/view-share-options";
import { ChevronRightIcon } from "@/src/components/common/icons";
import { useView } from "@/src/hooks/owner/use-views";
import type { ViewToast } from "@/src/features/owner/views/types";
import styles from "@/src/components/common/view-share-options.module.css";

export default function ViewShareOptions({
  viewId,
  ...props
}: {
  viewId: string;
  url: string;
  name: string;
  isPublic: boolean;
  onToast: (toast: ViewToast) => void;
}) {
  const view = useView(viewId);

  return (
    <details className={styles.panel}>
      <summary>
        Chia sẻ và nhúng
        <ChevronRightIcon />
      </summary>
      <ShareOptions
        {...props}
        allowThemeSwitch={view.data?.allowThemeSwitch ?? false}
      />
    </details>
  );
}
