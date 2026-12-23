import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { type GroupSummary, useAction, useGet } from '../api';
import { BoardArt } from '../components/board';
import { Empty, Loaded, NameForm, PageHeader } from '../components/ui';
import { formatDay } from '../i18n';

export const GroupsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const groups = useGet<GroupSummary[]>('/groups');
  const create = useAction<{ id: string }>(({ id }) => navigate(`/grupos/${id}/personas`));
  return (
    <>
      <PageHeader title={t('groups.title')} />
      <Loaded query={groups}>
        {(items) =>
          items.length === 0 ? (
            <Empty title={t('groups.empty')} help={t('groups.emptyHelp')} />
          ) : (
            <ul className="space-y-4">
              {items.map((group, index) => (
                <li key={group.id}>
                  <Link to={`/grupos/${group.id}`} className="tile block overflow-hidden">
                    <BoardArt
                      gameId={index % 2 ? 'carcassonne' : 'catan'}
                      className="h-16 w-full border-b-2 border-edge"
                    />
                    <div className="p-4">
                      <h2 className="text-2xl wrap-anywhere">{group.name}</h2>
                      <p className="text-muted">
                        {[
                          t('groups.people', { count: group.members }),
                          t('groups.matches', { count: group.matches }),
                          ...(group.lastPlayedOn
                            ? [t('groups.lastPlayed', { date: formatDay(group.lastPlayedOn) })]
                            : []),
                        ].join(' · ')}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      </Loaded>
      <div className="tile p-5">
        <NameForm
          label={t('groups.new')}
          submit={t('common.create')}
          placeholder={t('groups.namePlaceholder')}
          pending={create.isPending}
          error={create.error}
          onSubmit={(name) => create.mutate({ method: 'POST', path: '/groups', body: { name } })}
        />
      </div>
    </>
  );
};
