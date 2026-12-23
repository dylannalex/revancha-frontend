import { useTranslation } from 'react-i18next';
import type { MatchChange } from './api';
import { formatDay } from './i18n';

export const useChangeText = (gameId: string, nameOf: (playerId: string) => string) => {
  const { t } = useTranslation();
  const empty = t('history.empty');

  const breakdownText = (value: unknown) => {
    const entries = Object.entries((value ?? {}) as Record<string, number>).filter(
      ([, amount]) => amount > 0,
    );
    return entries.length === 0
      ? empty
      : entries
          .map(
            ([key, amount]) =>
              `${t(`games.${gameId}.breakdown.${key}` as 'games.catan.breakdown.cities')} ${amount}`,
          )
          .join(', ');
  };

  const valueText = (field: string, value: unknown) => {
    if (field === 'breakdown') return breakdownText(value);
    if (value === null || value === undefined) return empty;
    if (field === 'playedOn') return formatDay(String(value));
    if (field === 'durationMinutes') return t('match.minutes', { count: Number(value) });
    if (field === 'startingPlayerId') return nameOf(String(value));
    if (field === 'color') return t(`colors.${value}` as 'colors.red');
    if (field === 'note') return `«${value}»`;
    return String(value);
  };

  return ({ field, playerId, from, to }: MatchChange) => {
    const values = {
      player: playerId ? nameOf(playerId) : '',
      from: valueText(field, from),
      to: valueText(field, to),
    };
    if (field === 'player') {
      return from === null ? t('history.playerAdded', values) : t('history.playerRemoved', values);
    }
    if (field === 'isWinner') return to ? t('history.won', values) : t('history.lost', values);
    return t(`history.${field}` as 'history.score', values);
  };
};
