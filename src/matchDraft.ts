import type { Game, Match, Result } from './api';

export type DraftResult = {
  playerId: string;
  score: string;
  color: string | null;
  breakdown: Record<string, number> | null;
};

export type Draft = {
  gameId: string;
  results: DraftResult[];
  chosenWinner: string | null;
  playedOn: string;
  durationMinutes: string;
  note: string;
  startingPlayerId: string | null;
};

export const emptyDraft = (gameId: string, playedOn: string): Draft => ({
  gameId,
  results: [],
  chosenWinner: null,
  playedOn,
  durationMinutes: '',
  note: '',
  startingPlayerId: null,
});

export const draftFrom = (match: Match): Draft => ({
  gameId: match.gameId,
  results: match.results.map(({ playerId, score, color, breakdown }) => ({
    playerId,
    score: String(score),
    color,
    breakdown,
  })),
  chosenWinner: match.results.find((result) => result.isWinner)?.playerId ?? null,
  playedOn: match.playedOn,
  durationMinutes: match.durationMinutes?.toString() ?? '',
  note: match.note ?? '',
  startingPlayerId: match.startingPlayerId,
});

export const changeGame = (draft: Draft, game: Game): Draft => ({
  ...draft,
  gameId: game.id,
  chosenWinner: null,
  results: draft.results.slice(0, game.maxPlayers).map((result) => ({
    ...result,
    color: result.color && game.colors.includes(result.color) ? result.color : null,
    breakdown: null,
  })),
});

export const togglePlayer = (draft: Draft, playerId: string): Draft => {
  const isPlaying = draft.results.some((result) => result.playerId === playerId);
  if (!isPlaying) {
    const newcomer = { playerId, score: '', color: null, breakdown: null };
    return { ...draft, results: [...draft.results, newcomer] };
  }
  return {
    ...draft,
    results: draft.results.filter((result) => result.playerId !== playerId),
    chosenWinner: draft.chosenWinner === playerId ? null : draft.chosenWinner,
    startingPlayerId: draft.startingPlayerId === playerId ? null : draft.startingPlayerId,
  };
};

export const scoreOf = (game: Game, result: DraftResult): number | null => {
  const { breakdown } = result;
  if (breakdown) {
    return game.breakdown.reduce(
      (total, { key, pointsEach }) => total + (breakdown[key] ?? 0) * pointsEach,
      0,
    );
  }
  return /^\d{1,3}$/.test(result.score) ? Number(result.score) : null;
};

export const winnersOf = (game: Game, draft: Draft): string[] => {
  if (game.winner === 'single' && draft.chosenWinner) return [draft.chosenWinner];
  const scored = draft.results.map((result) => ({
    playerId: result.playerId,
    score: scoreOf(game, result),
  }));
  if (scored.length === 0 || scored.some(({ score }) => score === null)) return [];
  const highest = Math.max(...scored.map(({ score }) => score ?? 0));
  const leaders = scored.filter(({ score }) => score === highest).map(({ playerId }) => playerId);
  return game.winner === 'highest' || leaders.length === 1 ? leaders : [];
};

export const isComplete = (game: Game, draft: Draft) =>
  draft.results.length >= 2 &&
  draft.results.every((result) => scoreOf(game, result) !== null) &&
  winnersOf(game, draft).length > 0 &&
  draft.playedOn !== '';

export const toPayload = (game: Game, draft: Draft) => {
  const winners = winnersOf(game, draft);
  const results: Result[] = draft.results.map((result) => ({
    playerId: result.playerId,
    score: scoreOf(game, result) ?? 0,
    isWinner: winners.includes(result.playerId),
    color: result.color,
    breakdown: result.breakdown,
  }));
  return {
    gameId: game.id,
    playedOn: draft.playedOn,
    durationMinutes: draft.durationMinutes ? Number(draft.durationMinutes) : null,
    note: draft.note.trim() || null,
    startingPlayerId: draft.startingPlayerId,
    results,
  };
};
