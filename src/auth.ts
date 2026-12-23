import { queryClient, request } from './api';

export const signInWithGoogle = async () => {
  const { url } = await request<{ url: string }>('POST', '/auth/sign-in/social', {
    provider: 'google',
    callbackURL: window.location.pathname,
  });
  window.location.assign(url);
};

const toSlug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

export const signInLocally = async (name: string) => {
  const slug = toSlug(name);
  const credentials = { email: `${slug}@dev.test`, password: `local-only-${slug}` };
  await request('POST', '/auth/sign-in/email', credentials).catch(() =>
    request('POST', '/auth/sign-up/email', { ...credentials, name }),
  );
  await queryClient.invalidateQueries();
};

export const forgetSession = () => {
  queryClient.clear();
  window.location.assign('/');
};

export const signOut = async () => {
  await request('POST', '/auth/sign-out', {});
  forgetSession();
};
