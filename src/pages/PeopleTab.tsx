import { type FormEvent, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { type Friends, type Group, type Player, useAction, useGet } from '../api';
import {
  Button,
  ConfirmButton,
  ErrorNote,
  List,
  NameForm,
  PersonRow,
  Section,
  ShareLink,
  TextButton,
} from '../components/ui';
import { isSelectable, usePieceColor, usePlayerName } from '../players';

type TabProps = { group: Group };

const Claims = ({ group }: TabProps) => {
  const { t } = useTranslation();
  const nameOf = usePlayerName(group);
  const action = useAction();
  if (group.me.role !== 'admin' || group.claims.length === 0) return null;
  return (
    <Section title={t('people.claims')}>
      <List>
        {group.claims.map((claim) => {
          const path = `/groups/${group.id}/claims/${claim.id}`;
          return (
            <PersonRow
              key={claim.id}
              id={claim.playerId}
              name={t('people.claimLine', {
                player: nameOf(claim.playerId),
                guest: nameOf(claim.guestId),
              })}
            >
              <TextButton
                disabled={action.isPending}
                onClick={() => action.mutate({ method: 'DELETE', path })}
              >
                {t('people.reject')}
              </TextButton>
              <Button
                tone="primary"
                disabled={action.isPending}
                onClick={() => action.mutate({ method: 'POST', path: `${path}/approve` })}
              >
                {t('people.approve')}
              </Button>
            </PersonRow>
          );
        })}
      </List>
      <ErrorNote error={action.error} />
    </Section>
  );
};

const Invite = ({ group }: TabProps) => {
  const { t } = useTranslation();
  const regenerate = useAction();
  return (
    <Section title={t('people.invite')}>
      <div className="tile space-y-3 p-4">
        <p className="text-muted">{t('people.inviteHelp')}</p>
        <ShareLink path={`/unirse/${group.inviteCode}`} title={t('people.invite')} />
        {group.me.role === 'admin' && (
          <ConfirmButton
            key={group.inviteCode}
            label={t('people.regenerate')}
            message={t('people.regenerateConfirm')}
            pending={regenerate.isPending}
            error={regenerate.error}
            onConfirm={() =>
              regenerate.mutate({ method: 'POST', path: `/groups/${group.id}/invite-code` })
            }
          />
        )}
      </div>
    </Section>
  );
};

const FriendsToAdd = ({ group }: TabProps) => {
  const { t } = useTranslation();
  const friends = useGet<Friends>('/friends');
  const add = useAction();
  const present = new Set(
    group.players.filter((player) => player.status === 'active').map((player) => player.userId),
  );
  const missing = friends.data?.friends.filter((friend) => !present.has(friend.id)) ?? [];
  if (missing.length === 0) return null;
  return (
    <Section title={t('people.addFriends')}>
      <List>
        {missing.map((friend) => (
          <PersonRow key={friend.id} {...friend}>
            <Button
              disabled={add.isPending}
              onClick={() =>
                add.mutate({
                  method: 'POST',
                  path: `/groups/${group.id}/members`,
                  body: { userId: friend.id },
                })
              }
            >
              {t('people.add')}
            </Button>
          </PersonRow>
        ))}
      </List>
      <ErrorNote error={add.error} />
    </Section>
  );
};

const Member = ({ group, player }: TabProps & { player: Player }) => {
  const { t } = useTranslation();
  const fillOf = usePieceColor(group);
  const action = useAction();
  const path = `/groups/${group.id}/members/${player.id}`;
  const isMe = player.id === group.me.playerId;
  const isAdmin = player.role === 'admin';
  return (
    <PersonRow
      id={player.id}
      fill={fillOf(player.id)}
      name={isMe ? `${player.name} (${t('common.you')})` : player.name}
      image={player.image}
      to={player.userId && `/personas/${player.userId}`}
      detail={isAdmin && t('people.admin')}
    >
      {group.me.role === 'admin' && !isMe && (
        <div className="flex flex-wrap gap-x-2">
          <TextButton
            className="text-sm"
            disabled={action.isPending}
            onClick={() =>
              action.mutate({
                method: 'PATCH',
                path,
                body: { role: isAdmin ? 'member' : 'admin' },
              })
            }
          >
            {isAdmin ? t('people.removeAdmin') : t('people.makeAdmin')}
          </TextButton>
          <ConfirmButton
            label={t('people.remove')}
            message={t('people.removeConfirm', { name: player.name })}
            pending={action.isPending}
            error={action.error}
            onConfirm={() => action.mutate({ method: 'DELETE', path })}
          />
        </div>
      )}
    </PersonRow>
  );
};

const LinkForm = ({ group, guest, onDone }: TabProps & { guest: Player; onDone: () => void }) => {
  const { t } = useTranslation();
  const id = useId();
  const [playerId, setPlayerId] = useState('');
  const link = useAction(onDone);
  const members = group.players.filter((p) => p.role !== 'guest' && p.status === 'active');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    link.mutate({
      method: 'PUT',
      path: `/groups/${group.id}/guests/${guest.id}/link`,
      body: { playerId },
    });
  };
  return (
    <form onSubmit={submit} className="basis-full space-y-2">
      <label htmlFor={id} className="font-bold">
        {t('people.linkTo', { name: guest.name })}
      </label>
      <div className="flex gap-2">
        <select
          id={id}
          className="field min-w-0 flex-1"
          value={playerId}
          onChange={(event) => setPlayerId(event.target.value)}
        >
          <option value="" />
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
        <Button type="submit" tone="primary" disabled={!playerId || link.isPending}>
          {t('people.approve')}
        </Button>
      </div>
      <ErrorNote error={link.error} />
    </form>
  );
};

const Guest = ({ group, player }: TabProps & { player: Player }) => {
  const { t } = useTranslation();
  const nameOf = usePlayerName(group);
  const fillOf = usePieceColor(group);
  const [isLinking, setIsLinking] = useState(false);
  const unlink = useAction();
  const isAdmin = group.me.role === 'admin';
  const linkedTo = player.linkedToPlayerId;
  return (
    <PersonRow
      id={player.id}
      fill={fillOf(player.id)}
      name={player.name}
      detail={
        linkedTo
          ? t('people.linkedTo', { name: nameOf(linkedTo) })
          : t('groups.matches', { count: player.matches })
      }
    >
      {isAdmin && linkedTo && (
        <TextButton
          className="text-sm"
          disabled={unlink.isPending}
          onClick={() =>
            unlink.mutate({
              method: 'DELETE',
              path: `/groups/${group.id}/guests/${player.id}/link`,
            })
          }
        >
          {t('people.unlink')}
        </TextButton>
      )}
      {isAdmin && !linkedTo && (
        <TextButton
          className="text-sm"
          aria-expanded={isLinking}
          onClick={() => setIsLinking(!isLinking)}
        >
          {t('people.link')}
        </TextButton>
      )}
      {isLinking && !linkedTo && (
        <LinkForm group={group} guest={player} onDone={() => setIsLinking(false)} />
      )}
      <ErrorNote error={unlink.error} />
    </PersonRow>
  );
};

const Settings = ({ group }: TabProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const rename = useAction();
  const leave = useAction(() => navigate('/', { replace: true }));
  return (
    <Section title={t('people.settings')}>
      <div className="tile space-y-4 p-4">
        {group.me.role === 'admin' && (
          <NameForm
            key={group.name}
            label={t('people.rename')}
            submit={t('common.save')}
            initial={group.name}
            pending={rename.isPending}
            error={rename.error}
            onSubmit={(name) =>
              rename.mutate({ method: 'PATCH', path: `/groups/${group.id}`, body: { name } })
            }
          />
        )}
        <ConfirmButton
          label={t('people.leave')}
          message={t('people.leaveConfirm')}
          pending={leave.isPending}
          error={leave.error}
          onConfirm={() =>
            leave.mutate({
              method: 'DELETE',
              path: `/groups/${group.id}/members/${group.me.playerId}`,
            })
          }
        />
      </div>
    </Section>
  );
};

export const PeopleTab = ({ group }: TabProps) => {
  const { t } = useTranslation();
  const addGuest = useAction();
  const active = group.players.filter((player) => player.status === 'active');
  const members = active.filter((player) => player.role !== 'guest');
  const guests = active
    .filter((player) => player.role === 'guest')
    .sort((a, b) => Number(isSelectable(b)) - Number(isSelectable(a)));
  const past = group.players.filter((player) => player.status === 'left');
  return (
    <div className="space-y-8">
      <Claims group={group} />
      <Invite group={group} />
      <FriendsToAdd group={group} />
      <Section title={t('people.members')}>
        <List>
          {members.map((player) => (
            <Member key={player.id} group={group} player={player} />
          ))}
        </List>
      </Section>
      <Section title={t('people.guests')}>
        {guests.length > 0 ? (
          <List>
            {guests.map((player) => (
              <Guest key={player.id} group={group} player={player} />
            ))}
          </List>
        ) : (
          <p className="text-muted">{t('people.noGuests')}</p>
        )}
        <NameForm
          label={t('people.guestName')}
          submit={t('people.addGuest')}
          pending={addGuest.isPending}
          error={addGuest.error}
          onSubmit={(name) =>
            addGuest.mutate({ method: 'POST', path: `/groups/${group.id}/guests`, body: { name } })
          }
        />
      </Section>
      {past.length > 0 && (
        <Section title={t('people.left')}>
          <List>
            {past.map((player) => (
              <PersonRow key={player.id} id={player.id} name={player.name} image={player.image} />
            ))}
          </List>
        </Section>
      )}
      <Settings group={group} />
    </div>
  );
};
