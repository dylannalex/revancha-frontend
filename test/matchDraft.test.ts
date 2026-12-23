import { describe, expect, it } from 'vitest';
import type { Game } from '../src/api';
import {
  changeGame,
  type Draft,
  emptyDraft,
  isComplete,
  scoreOf,
  toPayload,
  togglePlayer,
  winnersOf,
} from '../src/matchDraft';

const catan: Game = {
  id: 'catan',
  minPlayers: 3,
  maxPlayers: 4,
  winner: 'single',
  targetScore: 10,
  colors: ['red', 'blue'],
  breakdown: [
    { key: 'settlements', pointsEach: 1, max: 5 },
    { key: 'cities', pointsEach: 2, max: 4 },
  ],
};
const carcassonne: Game = {
  ...catan,
  id: 'carcassonne',
  minPlayers: 2,
  maxPlayers: 2,
  winner: 'highest',
  colors: ['blue'],
};

const draftWith = (scores: Record<string, string>): Draft =>
  Object.entries(scores).reduce((draft, [playerId, score]) => {
    const next = togglePlayer(draft, playerId);
    const results = next.results.map((r) => (r.playerId === playerId ? { ...r, score } : r));
    return { ...next, results };
  }, emptyDraft('catan', '2026-12-01'));

describe('match draft', () => {
  it('suggests the highest score as the winner and respects a manual choice', () => {
    const draft = draftWith({ ana: '10', leo: '8' });
    expect(winnersOf(catan, draft)).toEqual(['ana']);
    expect(winnersOf(catan, { ...draft, chosenWinner: 'leo' })).toEqual(['leo']);
  });

  it('needs a choice when a single-winner game is tied, and shares it otherwise', () => {
    const draft = draftWith({ ana: '10', leo: '10' });
    expect(isComplete(catan, draft)).toBe(false);
    expect(winnersOf(carcassonne, draft)).toEqual(['ana', 'leo']);
  });

  it('adds up the breakdown', () => {
    const result = { playerId: 'ana', score: '', color: null, breakdown: { settlements: 2, cities: 3 } };
    expect(scoreOf(catan, result)).toBe(8);
  });

  it('is incomplete until every score is filled in', () => {
    expect(isComplete(catan, draftWith({ ana: '10', leo: '' }))).toBe(false);
    expect(isComplete(catan, draftWith({ ana: '10', leo: '0' }))).toBe(true);
  });

  it('forgets a removed player everywhere', () => {
    const draft = { ...draftWith({ ana: '1', leo: '2' }), chosenWinner: 'leo', startingPlayerId: 'leo' };
    expect(togglePlayer(draft, 'leo')).toMatchObject({ chosenWinner: null, startingPlayerId: null });
  });

  it('drops what does not fit when the game changes', () => {
    const draft = draftWith({ ana: '1', leo: '2', mia: '3' });
    const coloured = { ...draft, results: draft.results.map((r) => ({ ...r, color: 'red' })) };
    const changed = changeGame(coloured, carcassonne);
    expect(changed.results.map((r) => [r.playerId, r.color])).toEqual([
      ['ana', null],
      ['leo', null],
    ]);
  });

  it('sends blanks as null', () => {
    expect(toPayload(catan, draftWith({ ana: '10', leo: '8' }))).toMatchObject({
      durationMinutes: null,
      note: null,
      results: [{ isWinner: true }, { isWinner: false }],
    });
  });
});
