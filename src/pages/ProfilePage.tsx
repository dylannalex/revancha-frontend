import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { type Profile, request, type Summary, useAction, useGames, useGet } from '../api';
import { forgetSession, signOut } from '../auth';
import { BoardArt } from '../components/board';
import {
  Avatar,
  Button,
  ConfirmButton,
  Empty,
  ErrorNote,
  Loaded,
  PageHeader,
  Section,
} from '../components/ui';
import { formatDecimal, formatPercent } from '../i18n';

const GameStats = ({ gameId, stats }: { gameId: string; stats: Summary }) => {
  const { t } = useTranslation();
  const figures = [
    [t('profile.matches'), stats.matches],
    [t('profile.wins'), stats.wins],
    [t('profile.winRate'), formatPercent(stats.winRate)],
    [t('profile.average'), formatDecimal(stats.averageScore)],
    [t('profile.best'), stats.bestScore],
    [t('profile.streak'), stats.currentStreak],
    [t('profile.longestStreak'), stats.longestStreak],
  ];
  return (
    <section className="tile overflow-hidden">
      <BoardArt gameId={gameId} className="h-14 w-full border-b-2 border-edge" />
      <div className="space-y-3 p-4">
        <h2 className="text-xl">{t(`games.${gameId}.name` as 'games.catan.name')}</h2>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-x-4 gap-y-3">
          {figures.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-display text-2xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

const Versus = ({ profile }: { profile: Profile }) => {
  const { t } = useTranslation();
  const entries = Object.entries(profile.versus);
  if (entries.length === 0) return null;
  return (
    <Section title={t('profile.versus', { name: profile.name })}>
      <ul className="tile divide-y-2 divide-edge/15">
        {entries.map(([gameId, record]) => (
          <li key={gameId} className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-bold">{t(`games.${gameId}.name` as 'games.catan.name')}</p>
              <p className="text-sm text-muted">
                {t('profile.versusMatches', { count: record.matches })}
              </p>
            </div>
            <p className="font-display text-3xl font-semibold tabular-nums">
              {record.myWins} – {record.theirWins}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
};

const Friendship = ({ profile }: { profile: Profile }) => {
  const { t } = useTranslation();
  const action = useAction();
  const { relation, id } = profile;
  if (relation === 'self') return null;
  if (relation === 'friend') {
    return (
      <ConfirmButton
        label={t('friends.remove')}
        message={t('friends.removeConfirm')}
        pending={action.isPending}
        error={action.error}
        onConfirm={() => action.mutate({ method: 'DELETE', path: `/friends/${id}` })}
      />
    );
  }
  if (relation === 'requested') return <p className="text-muted">{t('friends.requested')}</p>;
  return (
    <div>
      <Button
        tone="primary"
        disabled={action.isPending}
        onClick={() => action.mutate({ method: 'POST', path: '/friends', body: { userId: id } })}
      >
        {relation === 'received' ? t('friends.accept') : t('friends.add')}
      </Button>
      <ErrorNote error={action.error} />
    </div>
  );
};

const Account = () => {
  const { t } = useTranslation();
  const leave = useMutation({ mutationFn: signOut });
  const remove = useMutation({
    mutationFn: () => request('DELETE', '/me'),
    onSuccess: forgetSession,
  });
  return (
    <Section title={t('profile.account')}>
      <div className="flex flex-wrap items-center gap-4">
        <Button disabled={leave.isPending} onClick={() => leave.mutate()}>
          {t('profile.signOut')}
        </Button>
        <ConfirmButton
          label={t('profile.delete')}
          message={t('profile.deleteConfirm')}
          pending={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate()}
        />
        <ErrorNote error={leave.error} />
      </div>
    </Section>
  );
};

export const ProfilePage = ({ userId }: { userId?: string }) => {
  const { t } = useTranslation();
  const params = useParams();
  const profile = useGet<Profile>(`/users/${userId ?? params.userId}`);
  const games = useGames();
  return (
    <Loaded query={profile}>
      {(data) => {
        const played = games.flatMap(({ id }) => {
          const stats = data.stats[id];
          return stats ? [{ id, stats }] : [];
        });
        return (
          <>
            <PageHeader title={data.name} action={<Avatar id={data.id} image={data.image} />} />
            <Friendship profile={data} />
            <Versus profile={data} />
            {played.length === 0 && (
              <Empty title={t('profile.noStats')} help={t('profile.noStatsHelp')} />
            )}
            {played.map(({ id, stats }) => (
              <GameStats key={id} gameId={id} stats={stats} />
            ))}
            {data.relation === 'self' && <Account />}
          </>
        );
      }}
    </Loaded>
  );
};
