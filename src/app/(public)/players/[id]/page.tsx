import { ViewTransition } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/common/back-link";
import { MediaImage } from "@/components/common/media-image";
import { ShareButton } from "@/components/common/share-button";
import { SectionHeader } from "@/components/common/section-header";
import { StatTile } from "@/components/common/stat-tile";
import { ActionGallery } from "@/components/media/action-gallery";
import { PlayerTag } from "@/components/players/player-tag";
import { SwipeNav } from "@/components/players/swipe-nav";
import { PlayerMilestoneBalls } from "@/components/stats/milestone-balls";
import { PlayerGameLogTable } from "@/components/stats/player-game-log-table";
import { PlayerTrendChart } from "@/components/stats/player-trend-chart";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { positionLabels } from "@/config/labels";
import { he } from "@/config/strings";
import { getData } from "@/lib/data";
import { shareMessage } from "@/lib/meta";
import { aggregateLines, seasonHighs, type HighKey } from "@/lib/stats/aggregate";
import { hasScoring, scoringByGameFromEvents, scoringTotal } from "@/lib/stats/scoring-from-events";
import { buildPlayerTrend } from "@/lib/stats/trends";
import { formatAverage, formatInt, formatPercent } from "@/lib/utils/numbers";
import { parseId } from "@/lib/utils/params";

const highLabels: Record<HighKey, string> = {
  points: he.stats.pointsLong,
  rebounds: he.stats.reboundsLong,
  assists: he.stats.assistsLong,
  steals: he.stats.stealsLong,
  blocks: he.stats.blocksLong,
  threeMade: he.stats.threesLong,
};

export async function generateMetadata({ params }: PageProps<"/players/[id]">): Promise<Metadata> {
  const id = parseId((await params).id);
  const data = getData();
  const [player, team] = await Promise.all([id ? data.getPlayer(id) : null, data.getTeam()]);
  if (!player) return { title: he.empty.notFound.title };
  const title = `#${player.jerseyNumber ?? ""} ${player.name} · ${team.name}`;
  const description = [player.position ? positionLabels[player.position] : null, player.nickname ? `״${player.nickname}״` : null, player.hashtag ? `#${player.hashtag}` : null, player.description]
    .filter(Boolean)
    .join(" · ");
  return { title: { absolute: title }, description, openGraph: { title, description, type: "profile" } };
}

export default async function PlayerPage({ params }: PageProps<"/players/[id]">) {
  const id = parseId((await params).id);
  if (!id) notFound();
  const data = getData();
  const [player, season, media, team, rosterAll] = await Promise.all([
    data.getPlayer(id),
    data.getActiveSeason(),
    data.getPlayerMedia(id, 12),
    data.getTeam(),
    data.getPlayers({ includeInactive: true }),
  ]);
  if (!player) notFound();

  const [games, lines] = season
    ? await Promise.all([data.getGames(season.id), data.getPlayerSeasonStatLines(id, season.id)])
    : [[], []];
  const agg = aggregateLines(id, lines);
  const highs = seasonHighs(lines);
  const gamesById = new Map(games.map((g) => [g.id, g]));
  const log = lines
    .map((l) => ({ line: l, game: gamesById.get(l.gameId)! }))
    .filter((x) => x.game)
    .sort((a, b) => b.game.tipoffAt.localeCompare(a.game.tipoffAt));
  const trend = buildPlayerTrend(id, games, lines);
  const pointEvents = await data.getPlayerPointsEvents(
    id,
    log.map((r) => r.game.id),
  );
  const scoringByGame = scoringByGameFromEvents(pointEvents);
  const seasonScoring = scoringTotal(scoringByGame.values());
  const showEventScoring = hasScoring(seasonScoring);

  const funFacts = [
    { label: he.roster.strength, value: player.strength },
    { label: he.roster.weakness, value: player.weakness },
    { label: he.roster.quote, value: player.quote },
  ].filter((f) => f.value);

  const roster = rosterAll.filter((p) => p.isActive);
  const pos = roster.findIndex((p) => p.id === id);
  const neighbor = (i: number) => {
    const p = pos >= 0 ? roster[i] : undefined;
    return p ? { href: `/players/${p.id}`, name: p.name } : null;
  };

  return (
    <SwipeNav prev={neighbor(pos - 1)} next={neighbor(pos + 1)}>
      <div className="space-y-8">
        <BackLink href="/players" label={he.roster.title} />

        <header className="card relative grid overflow-hidden md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="relative aspect-4/5 md:aspect-auto md:min-h-96">
            <ViewTransition name={`player-photo-${player.id}`} share="morph" default="none">
              <div className="absolute inset-0">
                <MediaImage
                  media={player.photo}
                  fallback="/placeholders/player.svg"
                  alt={he.media.playerPhoto(player.name)}
                  sizes="(min-width: 768px) 40vw, 100vw"
                  priority
                />
              </div>
            </ViewTransition>
          </div>
          <div className="space-y-4 p-5 md:self-center md:p-8">
            {player.jerseyNumber !== null ? (
              <span className="num block text-6xl leading-none font-black text-team md:text-8xl">#{player.jerseyNumber}</span>
            ) : null}
            <h1 data-user-content className="font-display text-4xl leading-tight font-black md:text-5xl">
              {player.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold text-muted">
              {player.position ? <span>{positionLabels[player.position]}</span> : null}
              {player.heightCm ? <span>{he.roster.heightCm(player.heightCm)}</span> : null}
              {player.teamRole ? <span data-user-content>{player.teamRole}</span> : null}
              {!player.isActive ? <Badge tone="warning">{he.roster.inactive}</Badge> : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {agg.gp >= 1 ? (
                <Link href={`/players/${player.id}/wrapped`} className={buttonVariants({ size: "sm" })}>
                  {he.fun.wrapped.cta}
                </Link>
              ) : null}
              <ShareButton path={`/players/${player.id}`} text={shareMessage.player(player, team)} />
            </div>
            {player.nickname || player.hashtag ? (
              <p className="flex flex-wrap items-baseline gap-x-3 font-display text-xl font-bold text-team-2">
                {player.nickname ? (
                  <span>
                    ״<span data-user-content>{player.nickname}</span>״
                  </span>
                ) : null}
                <PlayerTag player={player} className="text-base" />
              </p>
            ) : null}
            {player.description ? (
              <p data-user-content className="text-text/85">
                {player.description}
              </p>
            ) : null}
            {player.intro ? (
              <figure>
                <figcaption className="mb-1 text-xs font-semibold text-muted">
                  {he.roster.intro}
                </figcaption>
                <blockquote data-user-content className="font-display text-lg leading-snug font-extrabold">
                  {player.intro}
                </blockquote>
              </figure>
            ) : null}
          </div>
        </header>

        {funFacts.length ? (
          <dl className="grid gap-3 sm:grid-cols-3">
            {funFacts.map((f) => (
              <div key={f.label} className="card p-4">
                <dt className="text-xs font-semibold text-muted">{f.label}</dt>
                <dd data-user-content className="mt-1 font-display text-lg font-bold">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {agg.gp ? (
          <section>
            <SectionHeader title={he.roster.seasonAverages} />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatTile value={formatAverage(agg.ppg)} label={he.stats.pointsLong} size="lg" />
              <StatTile value={formatAverage(agg.rpg)} label={he.stats.reboundsLong} size="lg" />
              <StatTile value={formatAverage(agg.apg)} label={he.stats.assistsLong} size="lg" />
              {agg.three.attempted ? <StatTile value={formatPercent(agg.three.pct)} label={he.stats.threePct} size="lg" /> : null}
              {agg.steals.games ? <StatTile value={formatAverage(agg.steals.perGame)} label={he.stats.stealsLong} size="sm" /> : null}
              {agg.blocks.games ? <StatTile value={formatAverage(agg.blocks.perGame)} label={he.stats.blocksLong} size="sm" /> : null}
              {agg.fg.attempted ? <StatTile value={formatPercent(agg.fg.pct)} label={he.stats.fgPct} size="sm" /> : null}
              {agg.ft.attempted ? <StatTile value={formatPercent(agg.ft.pct)} label={he.stats.ftPct} size="sm" /> : null}
            </div>
          </section>
        ) : null}

        {agg.gp ? (
          <section>
            <SectionHeader title={he.roster.seasonTotals} />
            <div className="grid grid-cols-4 gap-2">
              <StatTile value={formatInt(agg.gp)} label={he.stats.gamesPlayed} size="sm" />
              <StatTile value={formatInt(agg.points)} label={he.stats.pointsLong} size="sm" />
              <StatTile value={formatInt(agg.rebounds)} label={he.stats.reboundsLong} size="sm" />
              <StatTile value={formatInt(agg.assists)} label={he.stats.assistsLong} size="sm" />
            </div>
            {showEventScoring ? (
              <div className="mt-2 grid grid-cols-3 gap-2">
                  <StatTile value={formatInt(seasonScoring.ft)} label={he.stats.ft} size="sm" />
                  <StatTile value={formatInt(seasonScoring.two)} label={he.live.twos} size="sm" />
                  <StatTile value={formatInt(seasonScoring.three)} label={he.stats.three} size="sm" />
              </div>
            ) : null}
          </section>
        ) : null}

        {agg.gp ? <PlayerMilestoneBalls aggregate={agg} /> : null}

        {highs.length ? (
          <section>
            <SectionHeader title={he.roster.seasonHighs} />
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {highs.map((h) => {
                const g = gamesById.get(h.gameId);
                return (
                  <li key={h.key}>
                    <Link href={`/games/${h.gameId}`} className="card flex items-center justify-between gap-2 p-3 hover:border-team/50">
                      <span>
                        <span className="block text-sm font-semibold">{highLabels[h.key]}</span>
                        {g ? (
                          <span className="text-xs text-muted">
                            {he.result.vs} <span data-user-content>{g.opponent}</span>
                          </span>
                        ) : null}
                      </span>
                      <span className="num text-3xl font-black text-team">{h.value}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {trend.length >= 2 ? (
          <section>
            <SectionHeader title={he.roster.trend} />
            <PlayerTrendChart points={trend} />
          </section>
        ) : null}

        {log.length ? (
          <section>
            <SectionHeader title={he.roster.gameLog} />
            <PlayerGameLogTable
              log={log}
              scoringByGame={
                showEventScoring
                  ? Object.fromEntries([...scoringByGame.entries()].map(([gameId, s]) => [String(gameId), s]))
                  : undefined
              }
            />
          </section>
        ) : null}

        {media.length ? (
          <section>
            <SectionHeader title={he.roster.actionShots} />
            <ActionGallery media={media} />
          </section>
        ) : null}
      </div>
    </SwipeNav>
  );
}
