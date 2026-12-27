import Link from "next/link";
import { Play } from "lucide-react";
import { MediaImage } from "@/components/common/media-image";
import { buttonVariants } from "@/components/ui/button";
import { difficultyLabels, exerciseCategoryLabels } from "@/config/labels";
import { he } from "@/config/strings";
import { cn } from "@/lib/utils/cn";
import type { Exercise } from "@/types/domain";

const difficultyTone = { easy: "text-win", medium: "text-warning", hard: "text-loss" } as const;

export function ExerciseCard({ exercise }: { exercise: Exercise }) {
  return (
    <article className="card overflow-hidden transition-colors hover:border-team/50">
      <Link href={`/plays/${exercise.id}`} className="group block">
        <div className="relative aspect-video bg-surface-2">
          <MediaImage
            media={exercise.thumbnail ?? exercise.image}
            fallback="/placeholders/exercise.svg"
            alt=""
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          />
          {exercise.video ? (
            <span className="absolute end-3 bottom-3 flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold">
              <Play className="size-3 fill-current" aria-hidden />
              {he.training.video}
            </span>
          ) : null}
        </div>
        <div className="space-y-2 p-4 pb-2">
          <h2 data-user-content className="font-display text-lg font-extrabold group-hover:text-team">
            {exercise.title}
          </h2>
          <p className="flex flex-wrap gap-x-3 text-xs font-semibold text-muted">
            <span>{exerciseCategoryLabels[exercise.category]}</span>
            {exercise.difficulty ? <span className={difficultyTone[exercise.difficulty]}>{difficultyLabels[exercise.difficulty]}</span> : null}
          </p>
          {exercise.description ? (
            <p data-user-content className="line-clamp-2 text-sm text-muted">
              {exercise.description}
            </p>
          ) : null}
        </div>
      </Link>
      {exercise.diagram ? (
        <div className="px-4 pb-4">
          <Link href={`/plays/${exercise.id}/practice`} className={cn(buttonVariants({ size: "sm", variant: "secondary" }), "w-full")}>
            {he.training.practice.button}
          </Link>
        </div>
      ) : null}
    </article>
  );
}
