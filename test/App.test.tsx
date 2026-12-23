import '../src/i18n';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { queryClient } from '../src/api';
import { App } from '../src/App';

const respondWith = (responses: Record<string, [number, unknown]>) =>
  vi.stubGlobal('fetch', async (path: string) => {
    const [status, body] = responses[path] ?? [404, { error: { code: 'NOT_FOUND' } }];
    return new Response(JSON.stringify(body), { status });
  });

const open = (path: string) =>
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );

const me: [number, unknown] = [200, { id: 'u1', name: 'Ana', image: null }];

beforeEach(() => {
  window.scrollTo = vi.fn(() => Promise.resolve()) as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.unstubAllGlobals();
});

it('survives browsers whose scrollTo returns a promise', async () => {
  respondWith({ '/api/me': me, '/api/groups': [200, []] });
  const { unmount } = open('/');
  await screen.findByText('Todavía no tienes grupos');
  expect(unmount).not.toThrow();
});

it('offers only the sign-in methods the server enables', async () => {
  respondWith({
    '/api/me': [401, { error: { code: 'UNAUTHENTICATED' } }],
    '/api/config': [200, { signIn: { google: true, dev: false }, games: [], rankingMinimumMatches: 5 }],
  });
  open('/');
  await screen.findByRole('button', { name: 'Entrar con Google' });
  expect(screen.queryByText('Entrada de desarrollo')).toBeNull();
});

it('explains a broken invite', async () => {
  respondWith({ '/api/me': me, '/api/invites/old': [404, { error: { code: 'INVALID_INVITE' } }] });
  open('/unirse/old');
  await screen.findByText(/ya no funciona/);
});
