"use client";

import { useState } from "react";
import Modal from "@/src/components/common/modal";
import Toast from "@/src/components/common/toast";
import ViewShareOptions, {
  type ShareFeedback,
} from "@/src/components/common/view-share-options";
import type { ViewPresentation } from "@/src/lib/view-presentation";

export default function ViewShareDialog({
  url,
  name,
  allowThemeSwitch,
  initialPresentation,
  onClose,
}: {
  url: string;
  name: string;
  allowThemeSwitch: boolean;
  initialPresentation: ViewPresentation;
  onClose: () => void;
}) {
  const [feedback, setFeedback] = useState<ShareFeedback | null>(null);

  return (
    <Modal
      open
      title="Chia sẻ trang dữ liệu"
      description={name}
      onClose={onClose}
    >
      <div className="ui-modal-body">
        <ViewShareOptions
          url={url}
          name={name}
          isPublic
          allowThemeSwitch={allowThemeSwitch}
          initialPresentation={initialPresentation}
          onToast={setFeedback}
        />
        <Toast
          message={feedback?.message ?? null}
          tone={feedback?.type}
          placement="inline"
          onDismiss={() => setFeedback(null)}
        />
      </div>
    </Modal>
  );
}
