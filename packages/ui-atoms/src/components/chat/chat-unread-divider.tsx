// coss base `.coss-base/chat/chat-unread-divider.tsx`, digest-pinned in scripts/coss/coss-lock.json at the
// pinned revision, taken wholesale with imports rewritten.

import type { ComponentProps, ReactElement } from "react";
import { cn } from "../../utils.js";

export function ChatUnreadDivider({
  children,
  className,
  ...props
}: ComponentProps<"div">): ReactElement {
  return (
    <div
      className={cn(
        "text-foreground my-4 flex items-center gap-3 text-xs font-medium",
        className,
      )}
      data-slot="chat-unread-divider"
      {...props}
    >
      <span aria-hidden="true" className="bg-input h-px flex-1" />
      {children}
      <span aria-hidden="true" className="bg-input h-px flex-1" />
    </div>
  );
}
