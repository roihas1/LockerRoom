"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { he } from "@/config/strings";
import { periodName, periodShortName } from "@/lib/live-stats/periods";
import { eventCallout } from "@/lib/stats/event-callout";
import { flowStats, type FlowPoint } from "@/lib/stats/quarters";
import { cn } from "@/lib/utils/cn";
import { formatInt } from "@/lib/utils/numbers";

const signed = (n: number) => (n > 0 ? `+${formatInt(n)}` : formatInt(n));

type ChartPoint = { x: number; margin: number };

/** The flow plus a point wherever the line crosses zero, so the two shaded areas split exactly on the tie line. */
function withZeroCrossings(flow: FlowPoint[]): ChartPoint[] {
  const points: ChartPoint[] = [];
  flow.forEach((p, i) => {
    const prev = flow[i - 1];
    if (prev && prev.margin * p.margin < 0) {
      points.push({ x: i - 1 + prev.margin / (prev.margin - p.margin), margin: 0 });
    }
    points.push({ x: i, margin: p.margin });
  });
  return points;
}

/**
 * Stroke pieces split on the tie line: above stays in our color, below (opponent lead) in red. Segments that only
 * sit on zero are skipped — the dashed axis already marks the tie.
 */
function strokeBySide(points: ChartPoint[], yOf: (margin: number) => number): { d: string; tone: "team" | "loss" }[] {
  const segs: { d: string; tone: "team" | "loss" }[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const tone: "team" | "loss" | null =
      a.margin > 0 || b.margin > 0 ? "team" : a.margin < 0 || b.margin < 0 ? "loss" : null;
    if (!tone) continue;
    segs.push({ d: `M${a.x},${yOf(a.margin)} L${b.x},${yOf(b.margin)}`, tone });
  }
  return segs;
}

/** What the scorer would say about a moment: when it was, the score, who led, and the basket that got it there. */
function describeMoment(point: FlowPoint, playerNames: Record<number, string>) {
  const a = he.live.analysis;
  const when = point.index === 0 ? a.flowAtStart : point.period != null ? periodName(point.period) : "";
  const lead = point.margin > 0 ? a.flowLeadBy(point.margin) : point.margin < 0 ? a.flowTrailBy(-point.margin) : a.periodTie;
  const name = point.play?.playerId != null ? (playerNames[point.play.playerId] ?? null) : null;
  const callout = point.play ? eventCallout(point.play, name) : null;
  return { when, lead, callout, us: point.us, them: point.them };
}

/**
 * Game flow: the real margin (us minus them) after every basket. Above the tie line the stroke and fill use our color;
 * below it (opponent lead) they use red — so a 26–29 score draws at −3, not on the dashed zero. Quarter bands sit behind.
 * Tap, click, hover or drag (or use the arrow keys) to read the exact score, lead and basket at any moment. The SVG only
 * draws shapes (stretched to the box with non-scaling strokes); every label is HTML, so text stays readable at any width.
 */
export function ScoreFlowChart({ flow, playerNames }: { flow: FlowPoint[]; playerNames: Record<number, string> }) {
  const [picked, setPicked] = useState<number | null>(null);
  const summaryId = useId();
  if (flow.length < 2) return null;
  const last = flow.length - 1;
  const stats = flowStats(flow);
  const final = flow[last]!.margin;
  // Draw the actual margin so brief opponent leads still cross below zero (smoothing was hiding them).
  const margins = flow.map((p) => p.margin);
  const top = Math.max(0, ...margins);
  const bottom = Math.min(0, ...margins);
  // Headroom so the line never touches the edges; the range always includes the tie line.
  const pad = Math.max(1, (top - bottom) * 0.12);
  const yMax = top + pad;
  const height = yMax - (bottom - pad);
  const y = (margin: number) => yMax - margin;
  const topPct = (margin: number) => (y(margin) / height) * 100;
  const xPct = (x: number) => (x / last) * 100;

  const points = withZeroCrossings(flow);
  const strokes = strokeBySide(points, y);
  const areaPath = (clamp: (margin: number) => number) =>
    `M0,${y(0)} ${points.map((p) => `L${p.x},${y(clamp(p.margin))}`).join(" ")} L${last},${y(0)} Z`;

  // Quarter bands: from the first basket of a period to the first basket of the next one.
  const periodStarts = new Map<number, number>();
  flow.forEach((p) => {
    if (p.period != null && !periodStarts.has(p.period)) periodStarts.set(p.period, p.index);
  });
  const starts = [...periodStarts.entries()].sort((a, b) => a[0] - b[0]);
  const bands = starts.map(([period, startIndex], i) => ({ period, x1: startIndex, x2: starts[i + 1]?.[1] ?? last }));

  const finalLabel = signed(final);
  const summary = he.live.analysis.flowSummary(finalLabel, stats.biggestLead, stats.biggestDeficit, stats.leadChanges);
  // Axis labels are whole numbers, so a side only gets one if its peak rounds to at least 1.
  const axisValues = [Math.round(top) > 0 ? top : null, 0, Math.round(bottom) < 0 ? bottom : null].filter((v): v is number => v !== null);

  const moment = picked === null ? null : describeMoment(flow[picked]!, playerNames);
  const pickedMargin = picked === null ? 0 : flow[picked]!.margin;
  const momentText = moment ? [moment.when, `${moment.us}–${moment.them}`, moment.lead, moment.callout].filter(Boolean).join(", ") : he.live.analysis.flowPrompt;

  // The pointer's horizontal position along the chart, snapped to the nearest basket.
  const pick = (clientX: number, plot: HTMLElement) => {
    const rect = plot.getBoundingClientRect();
    const fraction = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    setPicked(Math.min(last, Math.max(0, Math.round(fraction * last))));
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Keep receiving moves when a finger or mouse drag leaves the box.
    event.currentTarget.setPointerCapture(event.pointerId);
    pick(event.clientX, event.currentTarget);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => pick(event.clientX, event.currentTarget);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 5 : 1;
    const from = picked ?? 0;
    let next: number;
    // The plot is always left-to-right (time runs rightwards), whatever the page direction.
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = from + step;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = from - step;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key === "Escape") {
      setPicked(null);
      return;
    } else return;
    event.preventDefault();
    setPicked(Math.min(last, Math.max(0, next)));
  };

  return (
    <figure className="space-y-4">
      <dl className="grid grid-cols-4 gap-1.5 text-center">
        <FlowStat label={he.live.analysis.flowFinal} value={finalLabel} tone={final > 0 ? "team" : final < 0 ? "loss" : undefined} />
        <FlowStat label={he.live.analysis.flowBiggestLead} value={formatInt(stats.biggestLead)} tone={stats.biggestLead ? "team" : undefined} />
        <FlowStat label={he.live.analysis.flowBiggestDeficit} value={formatInt(stats.biggestDeficit)} tone={stats.biggestDeficit ? "loss" : undefined} />
        <FlowStat label={he.live.analysis.flowLeadChanges} value={formatInt(stats.leadChanges)} />
      </dl>

      {/* Fixed height, so picking a moment never makes the chart below jump. */}
      <div className="min-h-[4.5rem] rounded-xl bg-surface-2 px-3 py-2.5" aria-hidden>
        {moment ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted">{moment.when}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-bold",
                  pickedMargin > 0 ? "bg-team/15 text-team" : pickedMargin < 0 ? "bg-loss/15 text-loss" : "bg-surface-3 text-muted",
                )}
              >
                {moment.lead}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span dir="ltr" className="num text-xl font-bold">
                <span className="text-team">{formatInt(moment.us)}</span>
                <span className="text-muted">–</span>
                <span className="text-loss">{formatInt(moment.them)}</span>
              </span>
              <span className="min-w-0 truncate text-sm text-muted">{moment.callout}</span>
            </div>
          </div>
        ) : (
          <p className="flex min-h-[3rem] items-center text-sm text-muted">{he.live.analysis.flowPrompt}</p>
        )}
      </div>

      <div dir="ltr" className="ps-8 pe-1">
        <div
          role="slider"
          tabIndex={0}
          aria-label={he.live.analysis.flowSlider}
          aria-describedby={summaryId}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={picked ?? 0}
          aria-valuetext={momentText}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onKeyDown={onKeyDown}
          // Vertical swipes still scroll the page; horizontal ones scrub the chart.
          className="relative h-44 cursor-crosshair touch-pan-y select-none rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-team"
        >
          <svg viewBox={`0 0 ${last} ${height}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
            {bands.map((band, i) =>
              i % 2 === 0 ? (
                <rect key={band.period} x={band.x1} y={0} width={Math.max(0, band.x2 - band.x1)} height={height} fill="var(--color-surface-2)" />
              ) : null,
            )}
            <path d={areaPath((m) => Math.max(m, 0))} fill="var(--color-team)" fillOpacity={0.35} />
            <path d={areaPath((m) => Math.min(m, 0))} fill="var(--color-loss)" fillOpacity={0.45} />
            <line x1={0} x2={last} y1={y(0)} y2={y(0)} stroke="var(--color-muted)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            {strokes.map((seg, i) => (
              <path
                key={i}
                d={seg.d}
                fill="none"
                stroke={seg.tone === "team" ? "var(--color-team)" : "var(--color-loss)"}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>

          {axisValues.map((v) => (
            <span
              key={v}
              aria-hidden
              className="num pointer-events-none absolute -start-8 w-6 -translate-y-1/2 text-end text-[11px] text-muted"
              style={{ top: `${topPct(v)}%` }}
            >
              {v === 0 ? "0" : signed(Math.round(v))}
            </span>
          ))}

          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface",
              final > 0 ? "bg-team" : final < 0 ? "bg-loss" : "bg-text",
            )}
            style={{ insetInlineStart: "100%", top: `${topPct(final)}%` }}
          />

          {picked !== null ? (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-text/60"
                style={{ insetInlineStart: `${xPct(picked)}%` }}
              />
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-text",
                  pickedMargin > 0 ? "bg-team" : pickedMargin < 0 ? "bg-loss" : "bg-text",
                )}
                style={{ insetInlineStart: `${xPct(picked)}%`, top: `${topPct(pickedMargin)}%` }}
              />
            </>
          ) : null}
        </div>

        <div aria-hidden className="relative mt-1.5 h-4">
          {bands.map((band) => (
            <span
              key={band.period}
              className="absolute -translate-x-1/2 text-[11px] text-muted"
              style={{ insetInlineStart: `${xPct((band.x1 + band.x2) / 2)}%`, fontFamily: "var(--font-display)" }}
            >
              {periodShortName(band.period)}
            </span>
          ))}
        </div>
      </div>

      <figcaption className="space-y-1.5 text-center text-xs text-muted">
        <ul className="flex flex-wrap justify-center gap-3">
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-block size-2.5 rounded-sm bg-team/60" />
            {he.live.analysis.flowAhead}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-block size-2.5 rounded-sm bg-loss/60" />
            {he.live.analysis.flowBehind}
          </li>
        </ul>
        <p>{he.live.analysis.flowHint}</p>
        <p id={summaryId} className="sr-only">
          {summary}
        </p>
      </figcaption>
    </figure>
  );
}

function FlowStat({ label, value, tone }: { label: string; value: string; tone?: "team" | "loss" }) {
  return (
    <div className="flex flex-col justify-between gap-1 rounded-xl bg-surface-2 px-1.5 py-2">
      <dt className="text-[11px] leading-tight text-muted">{label}</dt>
      <dd dir="ltr" className={cn("num text-lg font-bold", tone === "team" && "text-team", tone === "loss" && "text-loss")}>
        {value}
      </dd>
    </div>
  );
}
