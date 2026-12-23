import {
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

export type Person = { id: string; name: string; image: string | null };

export type Game = {
  id: string;
  minPlayers: number;
  maxPlayers: number;
  winner: 'single' | 'highest';
  targetScore: number | null;
  colors: string[];
  breakdown: { key: string; pointsEach: number; max: number; exclusive?: boolean }[];
};

export type Config = {
  signIn: { google: boolean; dev: boolean };
  games: Game[];
  rankingMinimumMatches: number;
};

export type GroupSummary = {
  id: string;
  name: string;
  members: number;
  matches: number;
  lastPlayedOn: string | null;
};

export type Player = {
  id: string;
  userId: string | null;
  name: string;
  image: string | null;
  role: 'admin' | 'member' | 'guest';
  status: 'active' | 'left' | 'deleted';
  linkedToPlayerId: string | null;
  matches: number;
};

export type Group = {
  id: string;
  name: string;
  inviteCode: string;
  me: { playerId: string; role: 'admin' | 'member' };
  players: Player[];
  claims: { id: string; guestId: string; playerId: string }[];
};

export type Result = {
  playerId: string;
  score: number;
  isWinner: boolean;
  color: string | null;
  breakdown: Record<string, number> | null;
};

export type Match = {
  id: string;
  groupId: string;
  gameId: string;
  playedOn: string;
  durationMinutes: number | null;
  note: string | null;
  startingPlayerId: string | null;
  createdByPlayerId: string;
  version: number;
  deleted: boolean;
  results: Result[];
};

export type MatchChange = { field: string; playerId?: string; from: unknown; to: unknown };

export type MatchEvent = {
  version: number;
  type: 'created' | 'edited' | 'deleted' | 'restored';
  actorPlayerId: string;
  createdAt: string;
  changes: MatchChange[];
};

export type MatchDetail = Match & { canDelete: boolean; history: MatchEvent[] };

export type Summary = {
  matches: number;
  wins: number;
  winRate: number;
  averageScore: number;
  bestScore: number;
  currentStreak: number;
  longestStreak: number;
};

export type RankingRow = Summary & { playerId: string; position: number | null };

export type Relation = 'self' | 'friend' | 'requested' | 'received' | 'none';

export type Profile = Person & {
  relation: Relation;
  stats: Record<string, Summary>;
  versus: Record<string, { matches: number; myWins: number; theirWins: number }>;
};

export type Friends = {
  friendCode: string;
  friends: Person[];
  received: Person[];
  requested: Person[];
};

export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly warnings: string[] = [],
  ) {
    super(code);
  }
}

export const request = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const response = await fetch(`/api${path}`, {
    method,
    ...(body === undefined
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  }).catch(() => {
    throw new ApiFailure(0, 'OFFLINE');
  });
  const text = await response.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiFailure(response.status, 'GENERIC');
  }
  if (!response.ok) {
    throw new ApiFailure(
      response.status,
      payload?.error?.code ?? payload?.code ?? 'GENERIC',
      payload?.error?.warnings,
    );
  }
  return payload;
};

const liveRefreshInterval = 30_000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchInterval: liveRefreshInterval,
      refetchOnWindowFocus: 'always',
      staleTime: 5_000,
      retry: (failures, error) =>
        failures < 2 && error instanceof ApiFailure && (error.status === 0 || error.status >= 500),
    },
  },
});

export const useGet = <T>(path: string, enabled = true) =>
  useQuery({ queryKey: [path], queryFn: () => request<T>('GET', path), enabled });

export const useConfig = () =>
  useQuery({
    queryKey: ['/config'],
    queryFn: () => request<Config>('GET', '/config'),
    staleTime: Number.POSITIVE_INFINITY,
    refetchInterval: false,
    refetchOnWindowFocus: false,
  });

export const useGames = () => useConfig().data?.games ?? [];

export type Action = { method: string; path: string; body?: unknown };

export const useAction = <T = unknown>(onSuccess?: (result: T) => void) => {
  const client = useQueryClient();
  return useMutation<T, Error, Action>({
    mutationFn: ({ method, path, body }) => request<T>(method, path, body),
    onSuccess: (result) => {
      onSuccess?.(result);
      return client.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== '/config' });
    },
  });
};
