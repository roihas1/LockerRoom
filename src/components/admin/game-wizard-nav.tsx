import Link from "next/link";
import { he } from "@/config/strings";
import { cn } from "@/lib/utils/cn";

export type GameWizardStep = "details" | "stats" | "highlights" | "review";

const steps: { id: GameWizardStep; label: string }[] = [
  { id: "details", label: he.admin.wizard.details },
  { id: "stats", label: he.admin.wizard.stats },
  { id: "highlights", label: he.admin.wizard.highlights },
  { id: "review", label: he.admin.wizard.review },
];

export function GameWizardNav({ gameId, step }: { gameId: number; step: GameWizardStep }) {
  const currentIndex = steps.findIndex((s) => s.id === step);

  return (
    <nav aria-label={he.admin.wizard.step(currentIndex + 1, steps.length)}>
      <ol className="flex flex-wrap gap-2">
        {steps.map((s) => {
          const active = s.id === step;
          return (
            <li key={s.id}>
              <Link
                href={`/admin/games/${gameId}?step=${s.id}`}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "inline-flex rounded-xl px-3 py-1.5 text-xs font-semibold",
                  active ? "bg-team text-black" : "bg-surface-2 text-muted hover:text-text",
                )}
              >
                {s.label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
