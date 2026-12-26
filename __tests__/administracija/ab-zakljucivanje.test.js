import { beforeEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/admin/ab/conclude/route';

const m = vi.hoisted(() => ({ role: 'admin', eksperiment: null, izmijenjen: true, izmjena: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }) }));
vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({
  auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
  from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { role: m.role } }) }) }), update: () => { throw new Error('korisnička veza ne smije mijenjati'); } }),
}) }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: () => ({
  select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: m.eksperiment, error: null }) }) }),
  update: (x) => { m.izmjena(x); return { eq: () => ({ select: () => ({ single: async () => (m.izmijenjen ? { data: { id: 'x' }, error: null } : { data: null, error: { message: '0 rows' } }) }) }) }; },
}) }) }));
const zakljuci = (winner) => POST(new Request('http://localhost/', { method: 'POST', body: JSON.stringify({ experimentId: 'hrv_runner_pilot', winner }) }));
beforeEach(() => { Object.assign(m, { role: 'admin', eksperiment: { variants: ['control', 'runner'] }, izmijenjen: true }); m.izmjena.mockClear(); });

it('zaključuje samo admin, i s višeslovnom varijantom', async () => {
  expect((await zakljuci('runner')).status).toBe(200);
  expect(m.izmjena).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status: 'concluded', winner: 'runner' }));
  m.role = 'editor';
  expect((await zakljuci('runner')).status).toBe(403);
});

it('nepostojeća varijanta ili eksperiment ne mijenjaju bazu, a neizmijenjen redak nije uspjeh', async () => {
  expect((await zakljuci('a')).status).toBe(400);
  m.eksperiment = null;
  expect((await zakljuci('runner')).status).toBe(404);
  expect(m.izmjena).not.toHaveBeenCalled();
  Object.assign(m, { eksperiment: { variants: ['control', 'runner'] }, izmijenjen: false });
  expect((await zakljuci('runner')).status).toBe(500);
});
