import { ChevronDown, Trophy, UserPlus } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import {
  ApiFailure,
  type Game,
  type Group,
  type MatchDetail,
  useAction,
  useConfig,
  useGames,
  useGet,
} from '../api';
import { BoardArt, Pawn, pieceColor } from '../components/board';
import {
  Button,
  ErrorNote,
  Loaded,
  NameForm,
  PageHeader,
  Section,
  TextButton,
} from '../components/ui';
import { today } from '../i18n';
import {
  changeGame,
  type Draft,
  type DraftResult,
  draftFrom,
  emptyDraft,
  isComplete,
  scoreOf,
  toPayload,
  togglePlayer,
  winnersOf,
} from '../matchDraft';
import { isSelectable, usePieceColor, usePlayerName } from '../players';

const GamePicker = ({
  games,
  selected,
  onSelect,
}: {
  games: Game[];
  selected: string;
  onSelect: (game: Game) => void;
}) => {
  const { t } = useTranslation();
  return (
    <fieldset>
      <legend className="mb-3 font-display text-xl font-semibold">{t('match.game')}</legend>
      <div className="grid grid-cols-2 gap-3">
        {games.map((game) => (
          <label
            key={game.id}
            className="tile cursor-pointer overflow-hidden has-checked:bg-wheat has-checked:text-coal has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-lake"
          >
            <input
              type="radio"
              name="game"
              className="sr-only"
              checked={selected === game.id}
              onChange={() => onSelect(game)}
            />
            <BoardArt gameId={game.id} className="h-20 w-full border-b-2 border-edge" />
            <span className="block p-3 text-center font-display text-lg font-medium">
              {t(`games.${game.id}.name` as 'games.catan.name')}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};

const PlayerPicker = ({
  group,
  game,
  draft,
  onToggle,
  onGuestAdded,
}: {
  group: Group;
  game: Game;
  draft: Draft;
  onToggle: (playerId: string) => void;
  onGuestAdded: (playerId: string) => void;
}) => {
  const { t } = useTranslation();
  const nameOf = usePlayerName(group);
  const fillOf = usePieceColor(group);
  const [isAdding, setIsAdding] = useState(false);
  const addGuest = useAction<{ id: string }>(({ id }) => {
    onGuestAdded(id);
    setIsAdding(false);
  });
  const chosen = new Set(draft.results.map((result) => result.playerId));
  const isFull = chosen.size >= game.maxPlayers;
  const candidates = group.players
    .filter((player) => isSelectable(player) || chosen.has(player.id))
    .sort((a, b) => b.matches - a.matches);
  return (
    <Section title={t('match.players')}>
      <p className="text-muted">
        {t('match.playersHelp', {
          game: t(`games.${game.id}.name` as 'games.catan.name'),
          min: game.minPlayers,
          max: game.maxPlayers,
        })}
      </p>
      <div className="flex flex-wrap gap-2">
        {candidates.map(({ id }) => {
          const isChosen = chosen.has(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isChosen}
              disabled={!isChosen && isFull}
              onClick={() => onToggle(id)}
              className={`piece max-w-full ${isChosen ? 'bg-wheat text-coal' : 'bg-tile'}`}
            >
              <Pawn fill={fillOf(id)} className="size-6 shrink-0" />
              <span className="truncate">{nameOf(id)}</span>
            </button>
          );
        })}
        {!isFull && (
          <button
            type="button"
            aria-expanded={isAdding}
            onClick={() => setIsAdding(!isAdding)}
            className="piece border-dashed bg-transparent"
          >
            <UserPlus className="size-5" />
            {t('people.addGuest')}
          </button>
        )}
      </div>
      {isAdding && !isFull && (
        <NameForm
          label={t('people.guestName')}
          submit={t('people.add')}
          pending={addGuest.isPending}
          error={addGuest.error}
          onSubmit={(name) =>
            addGuest.mutate({ method: 'POST', path: `/groups/${group.id}/guests`, body: { name } })
          }
        />
      )}
    </Section>
  );
};

const BreakdownFields = ({
  game,
  result,
  name,
  onChange,
}: {
  game: Game;
  result: DraftResult;
  name: string;
  onChange: (breakdown: Record<string, number>) => void;
}) => {
  const { t } = useTranslation();
  const breakdown = result.breakdown ?? {};
  return (
    <div role="group" aria-label={name} className="grid gap-2 sm:grid-cols-2">
      {game.breakdown.map(({ key, max }) => {
        const label = t(`games.${game.id}.breakdown.${key}` as 'games.catan.breakdown.cities');
        const amount = breakdown[key] ?? 0;
        return (
          <label key={key} className="flex min-h-11 items-center justify-between gap-3">
            <span>{label}</span>
            {max === 1 ? (
              <input
                type="checkbox"
                className="size-7 accent-forest"
                checked={amount === 1}
                onChange={(event) => onChange({ ...breakdown, [key]: event.target.checked ? 1 : 0 })}
              />
            ) : (
              <input
                inputMode="numeric"
                className="field w-20! shrink-0 text-center tabular-nums"
                value={amount || ''}
                placeholder="0"
                onFocus={(event) => event.target.select()}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '').slice(0, 3);
                  onChange({ ...breakdown, [key]: Math.min(max, Number(digits)) });
                }}
              />
            )}
          </label>
        );
      })}
    </div>
  );
};

const ResultCard = ({
  game,
  result,
  name,
  fill,
  isWinner,
  takenColors,
  onChange,
  onWin,
}: {
  game: Game;
  result: DraftResult;
  name: string;
  fill: string;
  isWinner: boolean;
  takenColors: Set<string>;
  onChange: (result: DraftResult) => void;
  onWin: () => void;
}) => {
  const { t } = useTranslation();
  const score = scoreOf(game, result);
  return (
    <li className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <Pawn fill={fill} className="size-9 shrink-0" />
        <span className="min-w-0 flex-1 font-display text-lg font-medium wrap-anywhere">{name}</span>
        {result.breakdown ? (
          <output className="w-20 text-center font-display text-2xl font-semibold tabular-nums">
            {score}
          </output>
        ) : (
          <input
            inputMode="numeric"
            aria-label={t('match.scoreOf', { name })}
            className="field w-20! text-center font-display text-2xl font-semibold tabular-nums"
            value={result.score}
            onChange={(event) =>
              onChange({ ...result, score: event.target.value.replace(/\D/g, '').slice(0, 3) })
            }
          />
        )}
        {game.winner === 'single' ? (
          <button
            type="button"
            aria-pressed={isWinner}
            aria-label={t('match.markWinner', { name })}
            onClick={onWin}
            className={`grid size-11 shrink-0 place-items-center rounded-xl border-2 border-edge ${isWinner ? 'bg-wheat text-coal' : 'bg-inset text-muted'}`}
          >
            <Trophy className="size-5" />
          </button>
        ) : (
          <span className="grid size-11 shrink-0 place-items-center">
            {isWinner && (
              <Trophy role="img" aria-label={t('match.winner')} className="size-6 fill-wheat" />
            )}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label={t('match.color', { name })} className="-ml-1.5 flex">
          {game.colors.map((color) => {
            const isChosen = result.color === color;
            return (
              <button
                key={color}
                type="button"
                aria-label={t(`colors.${color}` as 'colors.red')}
                aria-pressed={isChosen}
                disabled={!isChosen && takenColors.has(color)}
                onClick={() => onChange({ ...result, color: isChosen ? null : color })}
                className="grid size-11 place-items-center disabled:opacity-25"
              >
                <span
                  className={`size-7 rounded-full border-2 border-coal ${isChosen ? 'ring-3 ring-lake ring-offset-2 ring-offset-tile' : ''}`}
                  style={{ background: pieceColor(color) }}
                />
              </button>
            );
          })}
        </div>
        <TextButton
          className="text-sm"
          onClick={() =>
            onChange(
              result.breakdown
                ? { ...result, breakdown: null, score: String(score ?? '') }
                : { ...result, breakdown: {} },
            )
          }
        >
          {result.breakdown ? t('match.breakdownOff') : t('match.breakdown')}
        </TextButton>
      </div>
      {result.breakdown && (
        <BreakdownFields
          game={game}
          result={result}
          name={name}
          onChange={(breakdown) => onChange({ ...result, breakdown })}
        />
      )}
    </li>
  );
};

const ExtraFields = ({
  draft,
  nameOf,
  onChange,
}: {
  draft: Draft;
  nameOf: (playerId: string) => string;
  onChange: (changes: Partial<Draft>) => void;
}) => {
  const { t } = useTranslation();
  const hasDetails = Boolean(draft.durationMinutes || draft.note || draft.startingPlayerId);
  return (
    <details className="tile group" open={hasDetails || undefined}>
      <summary className="flex min-h-13 list-none items-center justify-between px-4 font-display text-lg font-medium">
        {t('match.more')}
        <ChevronDown className="size-5 group-open:rotate-180" />
      </summary>
      <div className="grid gap-4 p-4 pt-1 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="font-bold">{t('match.duration')}</span>
          <input
            inputMode="numeric"
            className="field"
            value={draft.durationMinutes}
            onChange={(event) =>
              onChange({ durationMinutes: event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 4) })
            }
          />
        </label>
        <label className="space-y-1">
          <span className="font-bold">{t('match.starter')}</span>
          <select
            className="field"
            value={draft.startingPlayerId ?? ''}
            onChange={(event) => onChange({ startingPlayerId: event.target.value || null })}
          >
            <option value="">{t('match.nobody')}</option>
            {draft.results.map(({ playerId }) => (
              <option key={playerId} value={playerId}>
                {nameOf(playerId)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 sm:col-span-2">
          <span className="font-bold">{t('match.note')}</span>
          <textarea
            className="field py-2"
            rows={3}
            maxLength={500}
            value={draft.note}
            onChange={(event) => onChange({ note: event.target.value })}
          />
        </label>
      </div>
    </details>
  );
};

const MatchForm = ({
  group,
  games,
  initial,
  match,
}: {
  group: Group;
  games: Game[];
  initial: Draft;
  match?: MatchDetail;
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const nameOf = usePlayerName(group);
  const fillOf = usePieceColor(group);
  const [draft, setDraft] = useState(initial);
  const save = useAction<{ id: string } | null>((created) =>
    navigate(`/partidas/${created?.id ?? match?.id}`, { replace: true }),
  );
  const game = games.find(({ id }) => id === draft.gameId);
  if (!game) return null;

  const update = (next: Draft) => {
    save.reset();
    setDraft(next);
  };
  const winners = winnersOf(game, draft);
  const colors = new Set(draft.results.flatMap(({ color }) => (color ? [color] : [])));
  const failure = save.error instanceof ApiFailure ? save.error : null;
  const warnings = failure?.code === 'NEEDS_CONFIRMATION' ? failure.warnings : [];
  const isStale = failure?.code === 'STALE_MATCH';

  const submit = (confirmWarnings: boolean) => {
    const body = { ...toPayload(game, draft), confirmWarnings };
    save.mutate(
      match
        ? { method: 'PUT', path: `/matches/${match.id}`, body: { ...body, version: match.version } }
        : { method: 'POST', path: `/groups/${group.id}/matches`, body },
    );
  };
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(false);
  };

  return (
    <div className="space-y-8">
      {!match && (
        <GamePicker games={games} selected={game.id} onSelect={(next) => update(changeGame(draft, next))} />
      )}
      <PlayerPicker
        group={group}
        game={game}
        draft={draft}
        onToggle={(playerId) => update(togglePlayer(draft, playerId))}
        onGuestAdded={(playerId) => setDraft((current) => togglePlayer(current, playerId))}
      />
      <form onSubmit={handleSubmit} className="space-y-6">
        {draft.results.length > 0 && (
          <Section title={t('match.scores')}>
            {game.winner === 'highest' && <p className="text-muted">{t('match.tieHelp')}</p>}
            <ul className="tile divide-y-2 divide-edge/15">
              {draft.results.map((result) => (
                <ResultCard
                  key={result.playerId}
                  game={game}
                  result={result}
                  name={nameOf(result.playerId)}
                  fill={fillOf(result.playerId, result.color)}
                  isWinner={winners.includes(result.playerId)}
                  takenColors={colors}
                  onWin={() => update({ ...draft, chosenWinner: result.playerId })}
                  onChange={(changed) =>
                    update({
                      ...draft,
                      results: draft.results.map((other) =>
                        other.playerId === changed.playerId ? changed : other,
                      ),
                    })
                  }
                />
              ))}
            </ul>
          </Section>
        )}
        <label className="block space-y-1">
          <span className="font-bold">{t('match.date')}</span>
          <input
            type="date"
            required
            className="field"
            max={today()}
            value={draft.playedOn}
            onChange={(event) => update({ ...draft, playedOn: event.target.value })}
          />
        </label>
        <ExtraFields
          draft={draft}
          nameOf={nameOf}
          onChange={(changes) => update({ ...draft, ...changes })}
        />
        {warnings.length > 0 ? (
          <div role="alert" className="tile space-y-3 bg-wheat p-4 text-coal">
            <h2 className="text-lg">{t('match.review')}</h2>
            <ul className="list-disc pl-5">
              {warnings.map((warning) => (
                <li key={warning}>{t(`warnings.${warning}` as 'warnings.FEW_PLAYERS')}</li>
              ))}
            </ul>
            <Button disabled={save.isPending} onClick={() => submit(true)}>
              {t('match.saveAnyway')}
            </Button>
          </div>
        ) : (
          <>
            {isStale ? (
              <p role="alert" className="font-bold text-danger">
                {t('match.stale')}
              </p>
            ) : (
              <ErrorNote error={save.error} />
            )}
            <Button
              type="submit"
              tone="primary"
              className="w-full text-lg"
              disabled={save.isPending || !isComplete(game, draft)}
            >
              {match ? t('match.saveChanges') : t('match.save')}
            </Button>
          </>
        )}
      </form>
    </div>
  );
};

export const NewMatchPage = () => {
  const { t } = useTranslation();
  const { groupId } = useParams();
  const group = useGet<Group>(`/groups/${groupId}`);
  const config = useConfig();
  return (
    <>
      <PageHeader title={t('match.new')} back={`/grupos/${groupId}`} />
      <Loaded query={group}>
        {(data) => (
          <Loaded query={config}>
            {({ games }) => (
              <MatchForm
                group={data}
                games={games}
                initial={togglePlayer(emptyDraft(games[0]?.id ?? '', today()), data.me.playerId)}
              />
            )}
          </Loaded>
        )}
      </Loaded>
    </>
  );
};

const EditMatch = ({ match }: { match: MatchDetail }) => {
  const [opened] = useState(match);
  const group = useGet<Group>(`/groups/${opened.groupId}`);
  const games = useGames();
  return (
    <Loaded query={group}>
      {(data) =>
        games.length > 0 && (
          <MatchForm group={data} games={games} initial={draftFrom(opened)} match={opened} />
        )
      }
    </Loaded>
  );
};

export const EditMatchPage = () => {
  const { t } = useTranslation();
  const { matchId } = useParams();
  const match = useGet<MatchDetail>(`/matches/${matchId}`);
  return (
    <>
      <PageHeader title={t('match.edit')} back={`/partidas/${matchId}`} />
      <Loaded query={match}>{(data) => <EditMatch key={data.id} match={data} />}</Loaded>
    </>
  );
};
