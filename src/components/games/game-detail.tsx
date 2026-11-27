import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ResultBadge } from "@/components/common/result-badge";
import { ScoreBoard } from "@/components/common/scoreboard";
import { SectionHeader } from "@/components/common/section-header";
import { RoastBody } from "@/components/locker-room/roast-card";
import { ActionGallery } from "@/components/media/action-gallery";
import { VideoPlayer } from "@/components/media/video-player";
import { homeAwayLabels } from "@/config/labels";
import { he } from "@/config/strings";
import { isCalendarEligible } from "@/lib/calendar";
import { gameKindLabel, isUpcomingGame } from "@/lib/stats/games";
import { formatLongDate, formatTime, formatWeekday } from "@/lib/utils/dates";
import type { ReactNode } from "react";
import type { FeedItem, GameDetailData, GameEvent, GamePeriod, Team } from "@/types/domain";
import { AddToCalendar } from "./add-to-calendar";
import { BoxScoreTable } from "./box-score-table";
import { GameTabs, type GameTab } from "./game-tabs";
import { LiveGamePanel } from "./live-game-panel";
import { PlayByPlay } from "./play-by-play";
import { QuarterAnalysis } from "./quarter-analysis/quarter-analysis";
import { WazeButton } from "./waze-button";
import { PlayerOfGameCard } from "./player-of-game-card";
import { TeamTotals } from "./team-totals";

/**
 * Full game page body. Shared by the public game page and the admin review step.
 * Pass `events` (public page) for live/final play-by-play; live games also get realtime refresh.
 */
export function GameDetail({
  detail,
  team,
  events,
  periods,
  actions,
  roast,
  stickyTabs = false,
}: {
  detail: GameDetailData;
  team: Team;
  events?: GameEvent[];
  periods?: GamePeriod[];
  actions?: ReactNode;
  roast?: FeedItem | null;
  /** Dock the tab bar under the public site header while scrolling. Off where the page has a different header. */
  stickyTabs?: boolean;
}) {
  const { game, lines, players, media, playOfGame } = detail;
  const potg = players.find((p) => p.id === game.playerOfGameId) ?? null;
  const photos = media.filter((m) => m.kind === "image");
  const videos = media.filter((m) => m.kind === "video" && m.id !== playOfGame?.id);
  const isFinal = game.status === "final";
  const isLive = game.status === "live" && events !== undefined;
  const kind = gameKindLabel(game);

  const metaRow = (
    <dl className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted">
      <div className="flex items-center gap-1.5">
        <CalendarDays className="size-4" aria-hidden />
        <dt className="sr-only">{he.admin.gameForm.date}</dt>
        <dd>
          {formatWeekday(game.tipoffAt)} · {formatLongDate(game.tipoffAt)}
        </dd>
      </div>
      <div className="flex items-center gap-1.5">
        <Clock className="size-4" aria-hidden />
        <dt className="sr-only">{he.games.tipoff}</dt>
        <dd className="num">{formatTime(game.tipoffAt)}</dd>
      </div>
      {game.location ? (
        <div className="flex items-center gap-1.5">
          <MapPin className="size-4" aria-hidden />
          <dt className="sr-only">{he.games.location}</dt>
          <dd data-user-content>{game.location}</dd>
        </div>
      ) : null}
    </dl>
  );

  const actionRow = (
    <div className="mt-5 flex flex-wrap justify-center gap-2">
      <Link
        href={`/scouting?opponent=${encodeURIComponent(game.opponent)}`}
        className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-team hover:bg-team/10"
      >
        {he.scoutingPage.viewScouting}
      </Link>
      {game.isCup ? (
        <Link
          href="/cup-cliches?suggest=1"
          className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-team hover:bg-team/10"
        >
          {he.fun.cliche.fromGame}
        </Link>
      ) : null}
      {isCalendarEligible(game) ? <AddToCalendar game={game} team={team} /> : null}
      {game.location && isUpcomingGame(game) ? <WazeButton address={game.location} /> : null}
      {actions}
    </div>
  );

  const kindLabel = (
    <span className="font-semibold">
      {kind ? `${kind} · ` : null}
      {homeAwayLabels[game.homeAway]}
    </span>
  );

  const potgSection = potg ? (
    <section aria-labelledby="potg">
      <h2 id="potg" className="sr-only">
        {he.games.playerOfGame}
      </h2>
      <PlayerOfGameCard player={potg} line={lines.find((l) => l.playerId === potg.id)} note={game.potgNote} />
    </section>
  ) : null;

  const notesSection = (
    <>
      {game.recap ? (
        <section>
          <SectionHeader title={he.games.recap} />
          <div data-user-content className="card space-y-3 p-5 leading-relaxed whitespace-pre-line text-text/90">
            {game.recap}
          </div>
        </section>
      ) : null}

      {roast?.body ? (
        <section>
          <SectionHeader
            title={he.fun.roast.sectionTitle}
            href={`/locker-room/${roast.id}`}
            linkLabel={he.fun.roast.toLockerPost}
            icon={<span aria-hidden>🔥</span>}
          />
          <div className="card p-4">
            <RoastBody body={roast.body} playersById={new Map(roast.mentionedPlayers.map((p) => [p.id, p]))} />
          </div>
        </section>
      ) : null}

      {playOfGame ? (
        <section>
          <SectionHeader title={he.games.playOfGame} icon={<span aria-hidden>🎬</span>} />
          {playOfGame.kind === "video" ? (
            <VideoPlayer media={playOfGame} />
          ) : (
            <ActionGallery media={[playOfGame]} columns={2} />
          )}
          {playOfGame.caption ? (
            <p data-user-content className="mt-2 text-sm text-muted">
              {playOfGame.caption}
            </p>
          ) : null}
        </section>
      ) : null}
    </>
  );

  const photosSection = isFinal ? (
    <section>
      <SectionHeader title={he.games.photos} icon={<span aria-hidden>📸</span>} />
      {photos.length ? <ActionGallery media={photos} /> : <EmptyState emoji="📸" title={he.empty.photos.title} text={he.empty.photos.text} />}
    </section>
  ) : null;

  const videosSection = videos.length ? (
    <section>
      <SectionHeader title={he.games.videos} icon={<span aria-hidden>🎥</span>} />
      <ActionGallery media={videos} columns={2} />
    </section>
  ) : null;

  const mediaAndNotes = (
    <>
      {notesSection}
      {photosSection}
      {videosSection}
    </>
  );

  if (isLive && events) {
    return (
      <article className="space-y-8">
        <LiveGamePanel
          gameId={game.id}
          team={team}
          initial={{ game, lines, events, players, periods: periods ?? [] }}
          kindLabel={kindLabel}
          metaRow={metaRow}
          actionRow={actionRow}
          afterPlayByPlay={potgSection}
        />
        {mediaAndNotes}
      </article>
    );
  }

  const header = (
    <header className="card court-bg overflow-hidden p-5 md:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        {kindLabel}
        <ResultBadge game={game} />
      </div>
      <ScoreBoard game={game} team={team} size="lg" />
      {metaRow}
      {actionRow}
    </header>
  );

  // Finished games have too much to read in one scroll, so it is split into tabs under the scoreboard.
  if (isFinal) {
    const hasMedia = photos.length > 0 || videos.length > 0;
    const tabs: GameTab[] = [
      {
        id: "summary",
        label: he.games.tabs.summary,
        // With no photos or videos, the "no photos yet" note stays here instead of getting a tab of its own.
        content: (
          <>
            {potgSection}
            {notesSection}
            {hasMedia ? null : photosSection}
          </>
        ),
      },
      {
        id: "stats",
        label: he.games.tabs.stats,
        content: (
          <>
            <section>
              <SectionHeader title={he.games.boxScore} />
              {lines.length ? (
                <BoxScoreTable lines={lines} players={players} potgId={game.playerOfGameId} events={events} />
              ) : (
                <EmptyState emoji="📋" title={he.empty.boxScore.title} text={he.empty.boxScore.text} />
              )}
            </section>
            {lines.length ? (
              <section>
                <SectionHeader title={he.games.teamTotals} />
                <TeamTotals lines={lines} />
              </section>
            ) : null}
          </>
        ),
      },
    ];
    if (events && periods?.length) {
      tabs.push({
        id: "quarters",
        label: he.games.tabs.quarters,
        content: <QuarterAnalysis events={events} periods={periods} players={players} />,
      });
    }
    if (events?.length) {
      tabs.push({
        id: "plays",
        label: he.games.tabs.plays,
        content: (
          <section>
            <SectionHeader title={he.live.playByPlay} />
            <PlayByPlay events={events} players={players} periods={periods} />
          </section>
        ),
      });
    }
    if (hasMedia) {
      tabs.push({
        id: "media",
        label: he.games.tabs.media,
        content: (
          <>
            {photosSection}
            {videosSection}
          </>
        ),
      });
    }

    return (
      <article className="space-y-5">
        {header}
        <GameTabs tabs={tabs} label={he.games.tabs.label} sticky={stickyTabs} />
      </article>
    );
  }

  return (
    <article className="space-y-8">
      {header}
      {potgSection}
      {mediaAndNotes}
    </article>
  );
}
