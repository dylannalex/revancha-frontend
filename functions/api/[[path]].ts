import type { Fetcher, PagesFunction } from '@cloudflare/workers-types';

type Env = { BACKEND: Fetcher };

export const onRequest: PagesFunction<Env> = ({ request, env }) => env.BACKEND.fetch(request);
