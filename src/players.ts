import { useTranslation } from 'react-i18next';
import type { Group, Player } from './api';
import { neutralColor, pieceColor } from './components/board';

export const isSelectable = (player: Player) =>
  player.status === 'active' && player.linkedToPlayerId === null;

export const usePlayerName = (group: Group | undefined) => {
  const { t } = useTranslation();
  const players = new Map(group?.players.map((player) => [player.id, player]));
  return (playerId: string) => {
    const player = players.get(playerId);
    return !player || player.status === 'deleted' ? t('common.deletedPlayer') : player.name;
  };
};

export const usePieceColor = (group: Group) => {
  const order = new Map(group.players.map((player, index) => [player.id, index]));
  return (playerId: string, color: string | null = null) =>
    color ? pieceColor(color) : neutralColor(order.get(playerId) ?? 0);
};
