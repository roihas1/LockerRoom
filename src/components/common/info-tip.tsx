"use client";

import { CircleHelp } from "lucide-react";
import { Popover } from "radix-ui";
import { he } from "@/config/strings";

/**
 * Secondary help behind a small "?" button. Click or tap to open, so it works on touch
 * and keyboard, not only on hover.
 */
export function InfoTip({ label, text }: { label: string; text: string }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        type="button"
        aria-label={he.common.help(label)}
        className="-my-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:text-text"
      >
        <CircleHelp className="size-4" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          sideOffset={4}
          collisionPadding={16}
          className="z-60 w-max max-w-72 rounded-xl border border-border bg-surface-3 px-3 py-2 text-sm text-text shadow-lg"
        >
          {text}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
