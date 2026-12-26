import { readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import { popisStudija, zapisaniPrag } from '@/app/admin/prijemni/actions.js';

const m = vi.hoisted(() => ({ user: null, role: null, tablice: vi.fn(), greska: null }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({
  auth: { getUser: async () => ({ data: { user: m.user } }) },
  from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { role: m.role } }) }) }) }),
}) }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: (t) => {
  m.tablice(t);
  const c = { select: () => c, eq: () => c, order: async () => ({ data: [{ id: 'a' }], error: m.greska }), maybeSingle: async () => ({ data: { prag: 600 }, error: m.greska }) };
  return c;
} }) }));
beforeEach(() => { m.user = { id: 'u1' }; m.role = 'admin'; m.greska = null; m.tablice.mockClear(); });

it('podatke dobiva samo admin', async () => {
  for (const [user, role] of [[null, null], [{ id: 'u1' }, 'user'], [{ id: 'u1' }, 'editor']]) {
    Object.assign(m, { user, role });
    expect(await popisStudija()).toEqual({ greska: 'Nema pristupa.' });
    expect(await zapisaniPrag('a', 2025)).toEqual({ greska: 'Nema pristupa.' });
  }
  expect(m.tablice).not.toHaveBeenCalled();
  Object.assign(m, { user: { id: 'u1' }, role: 'admin' });
  expect(await popisStudija()).toEqual({ podaci: [{ id: 'a' }] });
  expect(await zapisaniPrag('a', 2025)).toEqual({ podaci: { prag: 600 } });
});

it('greška i neispravan zahtjev nisu prazan rezultat', async () => {
  m.greska = { message: 'x' };
  expect((await popisStudija()).greska).toBeTruthy();
  expect((await zapisaniPrag('a', 2025)).greska).toBeTruthy();
  m.greska = null;
  expect(await zapisaniPrag({}, 2025)).toEqual({ greska: 'Neispravan zahtjev.' });
  expect(await zapisaniPrag('a', '2025')).toEqual({ greska: 'Neispravan zahtjev.' });
});

it('stranica koristi zajedničku prijavu i ne čita zaštićene tablice', () => {
  const stranica = readFileSync('app/admin/prijemni/page.js', 'utf8');
  expect(stranica).not.toMatch(/@supabase\/supabase-js|studiji_view|from\('pragovi'\)|'\/login'/);
  expect(readFileSync('app/admin/layout.js', 'utf8')).not.toContain("'/login'");
});
