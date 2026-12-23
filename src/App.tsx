import { CircleUserRound, Handshake, Hexagon } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, Route, Routes, useLocation } from 'react-router';
import { ApiFailure, type Person, useGet } from './api';
import { Loaded, NotFound } from './components/ui';
import { FriendsPage } from './pages/FriendsPage';
import { GroupPage } from './pages/GroupPage';
import { GroupsPage } from './pages/GroupsPage';
import { FriendInvitePage, GroupInvitePage } from './pages/InvitePages';
import { EditMatchPage, NewMatchPage } from './pages/MatchFormPages';
import { MatchPage } from './pages/MatchPage';
import { ProfilePage } from './pages/ProfilePage';
import { SignInPage } from './pages/SignInPage';

const navigation = [
  { to: '/', label: 'nav.groups', Icon: Hexagon },
  { to: '/amigos', label: 'nav.friends', Icon: Handshake },
  { to: '/perfil', label: 'nav.profile', Icon: CircleUserRound },
] as const;

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const Layout = () => {
  const { t } = useTranslation();
  return (
    <>
      <ScrollToTop />
      <main className="mx-auto max-w-2xl space-y-6 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-32">
        <Outlet />
      </main>
      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-edge bg-tile pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto flex max-w-2xl">
          {navigation.map(({ to, label, Icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end
                className="group flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-bold text-muted aria-[current=page]:text-ink"
              >
                <span className="rounded-full border-2 border-transparent px-4 py-0.5 group-aria-[current=page]:border-coal group-aria-[current=page]:bg-wheat group-aria-[current=page]:text-coal">
                  <Icon className="size-5" />
                </span>
                {t(label)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
};

export const App = () => {
  const me = useGet<Person>('/me');
  if (me.error instanceof ApiFailure && me.error.status === 401) return <SignInPage />;
  return (
    <Loaded query={me}>
      {({ id }) => (
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<GroupsPage />} />
            <Route path="grupos/:groupId/partidas/nueva" element={<NewMatchPage />} />
            <Route path="grupos/:groupId/:tab?" element={<GroupPage />} />
            <Route path="partidas/:matchId" element={<MatchPage />} />
            <Route path="partidas/:matchId/editar" element={<EditMatchPage />} />
            <Route path="unirse/:code" element={<GroupInvitePage />} />
            <Route path="amigo/:code" element={<FriendInvitePage />} />
            <Route path="amigos" element={<FriendsPage />} />
            <Route path="perfil" element={<ProfilePage userId={id} />} />
            <Route path="personas/:userId" element={<ProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      )}
    </Loaded>
  );
};
