"use client";

import type { ReactNode } from "react";
import { useEmbedSize } from "@/src/hooks/viewer/use-embed-size";
import BrandMark from "@/src/components/common/brand-mark";
import styles from "@/src/components/viewer/published-view.module.css";

type ViewerShellProps = {
  children: ReactNode;
  compact?: boolean;
  embed?: boolean;
  autoSize?: boolean;
};

export default function ViewerShell({
  children,
  compact = false,
  embed = false,
  autoSize = false,
}: ViewerShellProps) {
  const ref = useEmbedSize(embed && autoSize);
  return (
    <main
      ref={ref}
      className={styles.shell}
      data-compact={compact || undefined}
      data-frame={embed || undefined}
    >
      <div className={styles.shellContent}>
        {!compact ? (
          <div className={styles.masthead}>
            <BrandMark />
            <span>Sheet2Web</span>
          </div>
        ) : null}
        {children}
      </div>
    </main>
  );
}
