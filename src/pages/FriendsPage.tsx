import { useTranslation } from 'react-i18next';
import { type Friends, type Person, useAction, useGet } from '../api';
import {
  Button,
  Empty,
  ErrorNote,
  List,
  Loaded,
  PageHeader,
  PersonRow,
  Section,
  ShareLink,
  TextButton,
} from '../components/ui';

export const FriendsPage = () => {
  const { t } = useTranslation();
  const friends = useGet<Friends>('/friends');
  const action = useAction();
  const accept = (person: Person) =>
    action.mutate({ method: 'POST', path: '/friends', body: { userId: person.id } });
  const discard = (person: Person) =>
    action.mutate({ method: 'DELETE', path: `/friends/${person.id}` });
  return (
    <>
      <PageHeader title={t('friends.title')} />
      <Loaded query={friends}>
        {(data) => (
          <>
            <ErrorNote error={action.error} />
            {data.received.length > 0 && (
              <Section title={t('friends.received')}>
                <List>
                  {data.received.map((person) => (
                    <PersonRow key={person.id} {...person}>
                      <TextButton disabled={action.isPending} onClick={() => discard(person)}>
                        {t('friends.decline')}
                      </TextButton>
                      <Button tone="primary" disabled={action.isPending} onClick={() => accept(person)}>
                        {t('friends.accept')}
                      </Button>
                    </PersonRow>
                  ))}
                </List>
              </Section>
            )}
            {data.friends.length > 0 ? (
              <List>
                {data.friends.map((person) => (
                  <PersonRow key={person.id} {...person} to={`/personas/${person.id}`} />
                ))}
              </List>
            ) : (
              <Empty title={t('friends.empty')} help={t('friends.emptyHelp')} />
            )}
            {data.requested.length > 0 && (
              <Section title={t('friends.requested')}>
                <List>
                  {data.requested.map((person) => (
                    <PersonRow key={person.id} {...person}>
                      <TextButton disabled={action.isPending} onClick={() => discard(person)}>
                        {t('friends.cancel')}
                      </TextButton>
                    </PersonRow>
                  ))}
                </List>
              </Section>
            )}
            <Section title={t('friends.link')}>
              <div className="tile space-y-3 p-5">
                <p className="text-muted">{t('friends.linkHelp')}</p>
                <ShareLink path={`/amigo/${data.friendCode}`} title={t('friends.link')} />
              </div>
            </Section>
          </>
        )}
      </Loaded>
    </>
  );
};
