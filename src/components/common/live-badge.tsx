import { he } from "@/config/strings";
import { cn } from "@/lib/utils/cn";

/** “שידור חי” chip — same language as the live game page status. */
export function LiveBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-2 rounded-full bg-loss/15 px-3 py-1 text-xs font-bold text-loss", className)}
      role="status"
    >
      <span className="size-2.5 rounded-full bg-loss" aria-hidden />
      {he.live.badge}
    </span>
  );
}
