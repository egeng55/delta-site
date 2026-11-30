/** @jest-environment node */
import { NextRequest } from 'next/server';
import { PATCH } from './route';
import { authorizeAccessOwner } from '@/lib/accessRequestServer';

jest.mock('@/lib/accessRequestServer', () => ({ authorizeAccessOwner: jest.fn() }));
const context = { params: Promise.resolve({ id: '11111111-1111-4111-8111-111111111111' }) };
const request = (body: string) => new NextRequest('https://delta.test/api/access-requests/fixture', {
  method: 'PATCH', headers: { 'content-type': 'application/json' }, body,
});
beforeEach(() => jest.clearAllMocks());

it('rejects an unauthenticated mutation without processing its body', async () => {
  jest.mocked(authorizeAccessOwner).mockResolvedValue({ ok: false, status: 401, error: 'Authentication required.' });
  const response = await PATCH(request('not-json'), context);
  expect(response.status).toBe(401);
  expect(response.headers.get('cache-control')).toBe('private, no-store');
});

it('rejects oversized chunked input before any database query', async () => {
  const from = jest.fn();
  jest.mocked(authorizeAccessOwner).mockResolvedValue({ ok: true, client: { from }, user: { id: 'owner' } } as never);
  const response = await PATCH(request(JSON.stringify({ status: 'reviewing', padding: 'x'.repeat(2049) })), context);
  expect(response.status).toBe(413);
  expect(from).not.toHaveBeenCalled();
});
