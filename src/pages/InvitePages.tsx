import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router';
import { type Person, type Relation, useAction, useGet } from '../api';
import { BoardArt } from '../components/board';
import { Button, ButtonLink, ErrorNote, useErrorText } from '../components/ui';

const Card = ({ title, help, children }: { title: string; help: string; children: React.ReactNode }) => (
  <div className="tile overflow-hidden">
    <BoardArt gameId="carcassonne" className="h-32 w-full border-b-2 border-edge" />
    <div className="space-y-4 p-6">
      <h1 className="text-3xl wrap-anywhere">{title}</h1>
      <p className="text-muted">{help}</p>
      {children}
    </div>
  </div>
);

const BrokenLink = ({ error }: { error: Error }) => {
  const { t } = useTranslation();
  const errorText = useErrorText();
  return (
    <Card title={t('app.name')} help={errorText(error)}>
      <ButtonLink to="/">{t('common.goHome')}</ButtonLink>
    </Card>
  );
};

export const GroupInvitePage = () => {
  const { t } = useTranslation();
  const { code } = useParams();
  const navigate = useNavigate();
  const invite = useGet<{ id: string; name: string; isMember: boolean }>(`/invites/${code}`);
  const join = useAction<{ id: string }>(({ id }) => navigate(`/grupos/${id}`, { replace: true }));
  if (invite.error) return <BrokenLink error={invite.error} />;
  if (!invite.data) return null;
  if (invite.data.isMember) return <Navigate to={`/grupos/${invite.data.id}`} replace />;
  return (
    <Card title={t('invite.title', { name: invite.data.name })} help={t('invite.help')}>
      <Button
        tone="primary"
        className="w-full text-lg"
        disabled={join.isPending}
        onClick={() => join.mutate({ method: 'POST', path: `/invites/${code}` })}
      >
        {t('invite.join')}
      </Button>
      <ErrorNote error={join.error} />
    </Card>
  );
};

export const FriendInvitePage = () => {
  const { t } = useTranslation();
  const { code } = useParams();
  const navigate = useNavigate();
  const person = useGet<Person & { relation: Relation }>(`/friend-codes/${code}`);
  const add = useAction(() => navigate('/amigos', { replace: true }));
  if (person.error) return <BrokenLink error={person.error} />;
  if (!person.data) return null;
  const { name, relation } = person.data;
  const canAdd = relation === 'none' || relation === 'received';
  const help = {
    self: t('friends.own'),
    friend: t('friends.alreadyFriends'),
    requested: t('friends.requested'),
    received: t('friends.inviteHelp'),
    none: t('friends.inviteHelp'),
  }[relation];
  return (
    <Card title={canAdd ? t('friends.inviteTitle', { name }) : name} help={help}>
      {canAdd ? (
        <Button
          tone="primary"
          className="w-full text-lg"
          disabled={add.isPending}
          onClick={() => add.mutate({ method: 'POST', path: `/friend-codes/${code}` })}
        >
          {relation === 'received' ? t('friends.accept') : t('friends.add')}
        </Button>
      ) : (
        <ButtonLink to="/amigos">{t('friends.title')}</ButtonLink>
      )}
      <ErrorNote error={add.error} />
    </Card>
  );
};
