import { Pencil, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { type Group, type MatchDetail, useAction, useGames, useGet } from '../api';
import { Pawn, ScoreTrack } from '../components/board';
import {
  Button,
  ButtonLink,
  ConfirmButton,
  ErrorNote,
  Loaded,
  PageHeader,
  Section,
} from '../components/ui';
import { useChangeText } from '../history';
import { formatDay, formatList, formatMoment } from '../i18n';
import { usePieceColor, usePlayerName } from '../players';

const Breakdown = ({ gameId, breakdown }: { gameId: string; breakdown: Record<string, number> }) => {
  const { t } = useTranslation();
  const entries = Object.entries(breakdown).filter(([, amount]) => amount > 0);
  return (
    <p className="text-sm text-muted">
      {entries
        .map(
          ([key, amount]) =>
            `${t(`games.${gameId}.breakdown.${key}` as 'games.catan.breakdown.cities')} ${amount}`,
        )
        .join(' · ')}
    </p>
  );
};

const History = ({ match, nameOf }: { match: MatchDetail; nameOf: (id: string) => string }) => {
  const { t } = useTranslation();
  const changeText = useChangeText(match.gameId, nameOf);
  return (
    <Section title={t('match.history')}>
      <ol className="tile divide-y-2 divide-edge/15">
        {match.history.toReversed().map((event) => (
          <li key={event.version} className="p-4">
            <p className="font-bold">
              {t(`history.${event.type}`, { name: nameOf(event.actorPlayerId) })}
            </p>
            <time dateTime={event.createdAt} className="text-sm text-muted">
              {formatMoment(event.createdAt)}
            </time>
            {event.changes.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 wrap-anywhere">
                {event.changes.map((change) => (
                  <li key={`${change.field}-${change.playerId}`}>{changeText(change)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </Section>
  );
};

const MatchView = ({ match, group }: { match: MatchDetail; group: Group }) => {
  const { t } = useTranslation();
  const nameOf = usePlayerName(group);
  const fillOf = usePieceColor(group);
  const game = useGames().find(({ id }) => id === match.gameId);
  const action = useAction();
  const results = match.results.toSorted(
    (a, b) => Number(b.isWinner) - Number(a.isWinner) || b.score - a.score,
  );
  const winners = results.filter((result) => result.isWinner).map((r) => nameOf(r.playerId));
  const facts = [
    formatDay(match.playedOn),
    ...(match.durationMinutes ? [t('match.minutes', { count: match.durationMinutes })] : []),
    ...(match.startingPlayerId
      ? [t('match.started', { name: nameOf(match.startingPlayerId) })]
      : []),
  ];
  return (
    <>
      <PageHeader
        title={t(`games.${match.gameId}.name` as 'games.catan.name')}
        back={`/grupos/${match.groupId}`}
        action={
          !match.deleted && (
            <ButtonLink to={`/partidas/${match.id}/editar`}>
              <Pencil className="size-5" />
              <span className="sr-only sm:not-sr-only">{t('match.edit')}</span>
            </ButtonLink>
          )
        }
      />
      {match.deleted && (
        <div role="status" className="tile space-y-3 bg-wheat p-4 text-coal">
          <p>{t('match.deletedNotice')}</p>
          {match.canDelete && (
            <Button
              disabled={action.isPending}
              onClick={() => action.mutate({ method: 'POST', path: `/matches/${match.id}/restore` })}
            >
              {t('match.restore')}
            </Button>
          )}
        </div>
      )}
      <div className="tile space-y-4 p-4">
        <div>
          <p className="font-display text-2xl font-semibold wrap-anywhere">
            {t('match.winners', { names: formatList(winners) })}
          </p>
          <p className="text-muted">{facts.join(' · ')}</p>
        </div>
        <ScoreTrack
          label={t('match.track')}
          target={game?.targetScore ?? null}
          pieces={results.map(({ playerId, score, color }) => ({
            id: playerId,
            name: nameOf(playerId),
            score,
            fill: fillOf(playerId, color),
          }))}
        />
        <ol className="divide-y-2 divide-edge/15">
          {results.map((result) => (
            <li key={result.playerId} className="flex items-center gap-3 py-3">
              <Pawn
                fill={fillOf(result.playerId, result.color)}
                className="size-9 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="font-bold wrap-anywhere">{nameOf(result.playerId)}</p>
                {result.breakdown && (
                  <Breakdown gameId={match.gameId} breakdown={result.breakdown} />
                )}
              </div>
              {result.isWinner && (
                <Trophy role="img" aria-label={t('match.winner')} className="size-6 fill-wheat" />
              )}
              <span className="font-display text-2xl font-semibold tabular-nums">{result.score}</span>
            </li>
          ))}
        </ol>
        {match.note && <p className="whitespace-pre-wrap wrap-anywhere">{match.note}</p>}
      </div>
      <History match={match} nameOf={nameOf} />
      {match.canDelete && !match.deleted && (
        <ConfirmButton
          label={t('match.delete')}
          message={t('match.deleteConfirm')}
          pending={action.isPending}
          error={action.error}
          onConfirm={() => action.mutate({ method: 'DELETE', path: `/matches/${match.id}` })}
        />
      )}
      {match.deleted && <ErrorNote error={action.error} />}
    </>
  );
};

const MatchWithGroup = ({ match }: { match: MatchDetail }) => {
  const group = useGet<Group>(`/groups/${match.groupId}`);
  return <Loaded query={group}>{(data) => <MatchView match={match} group={data} />}</Loaded>;
};

export const MatchPage = () => {
  const { matchId } = useParams();
  const match = useGet<MatchDetail>(`/matches/${matchId}`);
  return <Loaded query={match}>{(data) => <MatchWithGroup match={data} />}</Loaded>;
};
