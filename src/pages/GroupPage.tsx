import { useInfiniteQuery } from '@tanstack/react-query';
import { Plus, Trophy } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useParams } from 'react-router';
import {
  type Group,
  type Match,
  type RankingRow,
  request,
  useAction,
  useConfig,
  useGet,
} from '../api';
import { BoardArt, Pawn } from '../components/board';
import {
  Button,
  ButtonLink,
  Empty,
  ErrorNote,
  Loaded,
  NotFound,
  PageHeader,
  TextButton,
} from '../components/ui';
import { formatDay, formatDecimal, formatPercent } from '../i18n';
import { isSelectable, usePieceColor, usePlayerName } from '../players';
import { PeopleTab } from './PeopleTab';

type MatchPageData = { matches: Match[]; nextOffset: number | null };

const useMatches = (groupId: string, deleted: boolean, enabled = true) =>
  useInfiniteQuery({
    queryKey: [`/groups/${groupId}/matches`, deleted],
    queryFn: ({ pageParam }) =>
      request<MatchPageData>(
        'GET',
        `/groups/${groupId}/matches?offset=${pageParam}&deleted=${deleted}`,
      ),
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextOffset,
    enabled,
  });

const MatchCard = ({ match, group }: { match: Match; group: Group }) => {
  const { t } = useTranslation();
  const fillOf = usePieceColor(group);
  const nameOf = usePlayerName(group);
  return (
    <li>
      <Link to={`/partidas/${match.id}`} className="tile flex overflow-hidden">
        <BoardArt gameId={match.gameId} className="w-16 shrink-0 border-r-2 border-edge sm:w-24" />
        <div className="min-w-0 flex-1 p-3">
          <p className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-display text-lg font-medium">
              {t(`games.${match.gameId}.name` as 'games.catan.name')}
            </span>
            <time dateTime={match.playedOn} className="text-sm text-muted">
              {formatDay(match.playedOn)}
            </time>
          </p>
          <ul className="mt-1 space-y-1">
            {match.results
              .toSorted((a, b) => Number(b.isWinner) - Number(a.isWinner) || b.score - a.score)
              .map(({ playerId, color, isWinner, score }) => (
                <li key={playerId} className="flex items-center gap-2">
                  <Pawn fill={fillOf(playerId, color)} className="size-5 shrink-0" />
                  <span className={`truncate ${isWinner ? 'font-extrabold' : ''}`}>
                    {nameOf(playerId)}
                  </span>
                  {isWinner && (
                    <Trophy
                      role="img"
                      aria-label={t('match.winner')}
                      className="size-4 shrink-0 fill-wheat"
                    />
                  )}
                  <span className="ml-auto font-bold tabular-nums">{score}</span>
                </li>
              ))}
          </ul>
        </div>
      </Link>
    </li>
  );
};

const MatchList = ({ group, deleted, empty }: { group: Group; deleted: boolean; empty: React.ReactNode }) => {
  const { t } = useTranslation();
  const matches = useMatches(group.id, deleted);
  return (
    <Loaded query={matches}>
      {({ pages }) => {
        const items = pages.flatMap((page) => page.matches);
        if (items.length === 0) return empty;
        return (
          <div className="space-y-4">
            <ul className="space-y-3">
              {items.map((match) => (
                <MatchCard key={match.id} match={match} group={group} />
              ))}
            </ul>
            {matches.hasNextPage && (
              <Button
                className="w-full"
                disabled={matches.isFetchingNextPage}
                onClick={() => matches.fetchNextPage()}
              >
                {t('common.loadMore')}
              </Button>
            )}
          </div>
        );
      }}
    </Loaded>
  );
};

const MatchesTab = ({ group }: { group: Group }) => {
  const { t } = useTranslation();
  const [showsDeleted, setShowsDeleted] = useState(false);
  return (
    <div className="space-y-6">
      <ButtonLink
        to={`/grupos/${group.id}/partidas/nueva`}
        tone="primary"
        className="w-full text-lg"
      >
        <Plus className="size-6" />
        {t('group.newMatch')}
      </ButtonLink>
      <MatchList
        group={group}
        deleted={false}
        empty={<Empty title={t('group.noMatches')} help={t('group.noMatchesHelp')} />}
      />
      <TextButton aria-expanded={showsDeleted} onClick={() => setShowsDeleted(!showsDeleted)}>
        {t('group.deletedMatches')}
      </TextButton>
      {showsDeleted && (
        <MatchList
          group={group}
          deleted
          empty={<p className="text-muted">{t('group.noDeleted')}</p>}
        />
      )}
    </div>
  );
};

const RankingTable = ({ rows, group }: { rows: RankingRow[]; group: Group }) => {
  const { t } = useTranslation();
  const nameOf = usePlayerName(group);
  return (
    <table className="w-full tabular-nums">
      <thead className="text-sm text-muted">
        <tr>
          <th className="w-10 py-2 pl-3">
            <span className="sr-only">#</span>
          </th>
          <th className="py-2 text-left font-bold">{t('ranking.player')}</th>
          <th className="px-2 py-2 text-right font-bold">{t('ranking.winRate')}</th>
          <th className="px-2 py-2 text-right font-bold">{t('ranking.record')}</th>
          <th className="py-2 pr-3 pl-2 text-right font-bold">{t('ranking.average')}</th>
        </tr>
      </thead>
      <tbody className="divide-y-2 divide-edge/15">
        {rows.map((row) => (
          <tr key={row.playerId} className={row.playerId === group.me.playerId ? 'bg-inset' : ''}>
            <td className="py-3 pl-3 font-display text-xl font-semibold">{row.position}</td>
            <td className="py-3 font-bold wrap-anywhere">{nameOf(row.playerId)}</td>
            <td className="px-2 py-3 text-right font-display text-lg font-semibold">
              {formatPercent(row.winRate)}
            </td>
            <td className="px-2 py-3 text-right">
              {row.wins}/{row.matches}
            </td>
            <td className="py-3 pr-3 pl-2 text-right">{formatDecimal(row.averageScore)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

const RankingTab = ({ group }: { group: Group }) => {
  const { t } = useTranslation();
  const nameOf = usePlayerName(group);
  const rankings = useGet<Record<string, RankingRow[]>>(`/groups/${group.id}/rankings`);
  const config = useConfig().data;
  const minimum = config?.rankingMinimumMatches ?? 0;
  return (
    <Loaded query={rankings}>
      {(tables) => {
        const played = (config?.games ?? []).flatMap(({ id }) => {
          const rows = tables[id];
          return rows ? [{ id, rows }] : [];
        });
        if (played.length === 0) {
          return (
            <Empty title={t('ranking.empty')} help={t('ranking.emptyHelp', { count: minimum })} />
          );
        }
        return (
          <div className="space-y-6">
            {played.map(({ id, rows }) => {
              const ranked = rows.filter((row) => row.position !== null);
              const unranked = rows.filter((row) => row.position === null);
              return (
                <section key={id} className="tile overflow-hidden">
                  <BoardArt gameId={id} className="h-14 w-full border-b-2 border-edge" />
                  <h2 className="px-3 pt-3 text-xl">
                    {t(`games.${id}.name` as 'games.catan.name')}
                  </h2>
                  {ranked.length > 0 && <RankingTable rows={ranked} group={group} />}
                  {unranked.length > 0 && (
                    <div className="border-t-2 border-edge/15 p-3">
                      <h3 className="text-base">{t('ranking.unranked')}</h3>
                      <ul className="mt-1 space-y-1">
                        {unranked.map((row) => (
                          <li key={row.playerId} className="flex justify-between gap-3">
                            <span className="min-w-0 wrap-anywhere">{nameOf(row.playerId)}</span>
                            <span className="shrink-0 text-muted">
                              {t('ranking.missing', { count: minimum - row.matches })}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        );
      }}
    </Loaded>
  );
};

const ClaimBanner = ({ group }: { group: Group }) => {
  const { t } = useTranslation();
  const fillOf = usePieceColor(group);
  const nameOf = usePlayerName(group);
  const storageKey = `revancha:no-guest:${group.id}`;
  const [isDismissed, setIsDismissed] = useState(() => localStorage.getItem(storageKey) !== null);
  const action = useAction();
  if (group.me.role === 'admin') return null;

  const pending = group.claims.find((claim) => claim.playerId === group.me.playerId);
  if (pending) {
    return (
      <div role="status" className="tile flex flex-wrap items-center justify-between gap-2 p-4">
        <p className="min-w-0 flex-1 basis-56">
          {t('group.claimPending', { name: nameOf(pending.guestId) })}
        </p>
        <TextButton
          disabled={action.isPending}
          onClick={() =>
            action.mutate({ method: 'DELETE', path: `/groups/${group.id}/claims/${pending.id}` })
          }
        >
          {t('group.claimCancel')}
        </TextButton>
      </div>
    );
  }

  const guests = group.players.filter(
    (player) => player.role === 'guest' && isSelectable(player) && player.matches > 0,
  );
  const isLinked = group.players.some((player) => player.linkedToPlayerId === group.me.playerId);
  if (isDismissed || isLinked || guests.length === 0) return null;
  return (
    <section className="tile space-y-3 p-4">
      <h2 className="text-xl">{t('group.claimTitle')}</h2>
      <p className="text-muted">{t('group.claimHelp')}</p>
      <div className="flex flex-wrap items-center gap-2">
        {guests.map((guest) => (
          <Button
            key={guest.id}
            disabled={action.isPending}
            onClick={() =>
              action.mutate({
                method: 'POST',
                path: `/groups/${group.id}/claims`,
                body: { guestId: guest.id },
              })
            }
          >
            <Pawn fill={fillOf(guest.id)} className="size-6" />
            {guest.name}
          </Button>
        ))}
        <TextButton
          onClick={() => {
            localStorage.setItem(storageKey, 'true');
            setIsDismissed(true);
          }}
        >
          {t('group.claimNone')}
        </TextButton>
      </div>
      <ErrorNote error={action.error} />
    </section>
  );
};

const tabs = [
  { path: '', label: 'group.tabs.matches', Tab: MatchesTab },
  { path: 'ranking', label: 'group.tabs.ranking', Tab: RankingTab },
  { path: 'personas', label: 'group.tabs.people', Tab: PeopleTab },
] as const;

export const GroupPage = () => {
  const { t } = useTranslation();
  const { groupId, tab = '' } = useParams();
  const group = useGet<Group>(`/groups/${groupId}`);
  const current = tabs.find(({ path }) => path === tab);
  if (!current) return <NotFound />;
  const { Tab } = current;
  return (
    <Loaded query={group}>
      {(data) => (
        <>
          <PageHeader title={data.name} back="/" />
          <nav aria-label={data.name} className="tile flex p-1">
            {tabs.map(({ path, label }) => (
              <NavLink
                key={path}
                end
                to={`/grupos/${groupId}${path && `/${path}`}`}
                className="flex min-h-11 flex-1 items-center justify-center rounded-xl font-display font-medium aria-[current=page]:bg-lake aria-[current=page]:text-coal"
              >
                {t(label)}
              </NavLink>
            ))}
          </nav>
          <ClaimBanner group={data} />
          <Tab group={data} />
        </>
      )}
    </Loaded>
  );
};
