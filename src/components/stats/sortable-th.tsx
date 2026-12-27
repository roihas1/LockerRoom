"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { he } from "@/config/strings";
import type { SortDir } from "@/lib/stats/sort-value";
import { cn } from "@/lib/utils/cn";

/** Clickable stats-table header; active column shows asc/desc arrow. */
export function SortableTh({
  label,
  active,
  dir = "desc",
  onSort,
  align = "center",
  sticky,
}: {
  label: string;
  active: boolean;
  dir?: SortDir;
  onSort: () => void;
  align?: "start" | "center";
  sticky?: boolean;
}) {
  const Arrow = dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
      className={cn("p-0 font-semibold", sticky && "sticky start-0 z-10 bg-surface-2", align === "start" ? "text-start" : "text-center")}
    >
      <button
        type="button"
        onClick={onSort}
        className={cn(
          "flex w-full items-center gap-0.5 px-2.5 py-2.5 hover:text-text",
          align === "start" ? "justify-start px-3" : "justify-center",
          active && "text-team",
        )}
        aria-label={`${he.statsPage.sortBy} ${label}`}
      >
        {label}
        {/* Always laid out, so choosing a column never shifts the others. */}
        <Arrow className={cn("size-3", !active && "invisible")} aria-hidden />
      </button>
    </th>
  );
}
