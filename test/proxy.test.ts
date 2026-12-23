import { expect, it, vi } from 'vitest';
import { onRequest } from '../functions/api/[[path]]';

it('forwards the request to the backend untouched', async () => {
  const request = new Request('https://revancha.test/api/groups?x=1', { method: 'POST' });
  const response = new Response('ok', { status: 201 });
  const fetch = vi.fn(async () => response);
  const context = { request, env: { BACKEND: { fetch } } } as unknown as Parameters<typeof onRequest>[0];

  expect(await onRequest(context)).toBe(response);
  expect(fetch).toHaveBeenCalledWith(request);
});
