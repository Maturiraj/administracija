// @vitest-environment happy-dom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { eksperimenti, konverzije } from '@/app/admin/ab/actions.js';
import Stranica from '@/app/admin/ab/page.js?lang.jsx';

const m = vi.hoisted(() => ({ user: null, role: null, tablice: vi.fn(), greska: {} }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({
  auth: { getUser: async () => ({ data: { user: m.user } }) },
  from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { role: m.role } }) }) }) }),
}) }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: (t) => {
  m.tablice(t);
  const uvjeti = {}; let meta = {};
  const c = { select: () => c, order: () => c, limit: () => c, contains: (_, v) => { meta = v; return c; }, single: async () => ({ data: { variants: ['a', 'b'] }, error: m.greska[t] ?? null }), eq: (k, v) => { uvjeti[k] = v; return c; },
    then: (ok) => ok({ error: m.greska[t] ?? null, ...{
      ab_experiments: { data: [{ id: 'copy', name: 'Test teksta', variants: ['a', 'b'], weights: [50, 50], status: 'active' }] },
      ab_assignments: { count: uvjeti.experiment_id === 'copy' ? (uvjeti.variant === 'a' ? 1200 : 800) : 0 },
      analytics_events: meta.experiment !== 'copy' ? { count: 0, data: [] } : meta.variant ? { count: meta.variant === 'a' ? 600 : 200 } : { data: [{ meta: { conversion_event: 'klik' } }] },
    }[t] }) };
  return c;
} }) }));
beforeEach(() => { Object.assign(m, { user: { id: 'u1' }, role: 'admin', greska: {} }); m.tablice.mockClear(); });
afterEach(cleanup);

it('podatke dobiva samo admin', async () => {
  for (const [user, role] of [[null, null], [{ id: 'u1' }, 'user'], [{ id: 'u1' }, 'editor']]) {
    Object.assign(m, { user, role });
    expect(await eksperimenti()).toEqual({ greska: 'Nema pristupa.' });
    expect(await konverzije('copy')).toEqual({ greska: 'Nema pristupa.' });
  }
  expect(m.tablice).not.toHaveBeenCalled();
});

it('broji dodjele svih korisnika po varijanti', async () => {
  expect((await eksperimenti()).podaci[0].dodjele).toEqual({ a: 1200, b: 800 });
  render(<Stranica />);
  fireEvent.click(await screen.findByText('Test teksta'));
  expect(await screen.findByText('1200 (60% actual | 50% target)')).toBeTruthy();
  expect(screen.getByText('2000 total')).toBeTruthy();
  expect(await screen.findByText('CVR: 50.0%')).toBeTruthy();
  expect(screen.getByText('CVR: 25.0%')).toBeTruthy();
});

it('greška baze se vidi, a ne izgleda kao nula', async () => {
  m.greska = { ab_assignments: { message: 'x' } };
  render(<Stranica />);
  expect((await screen.findByRole('alert')).textContent).toBe('Dodjele nisu učitane.');
  cleanup();
  m.greska = { analytics_events: { message: 'x' } };
  render(<Stranica />);
  fireEvent.click(await screen.findByText('Test teksta'));
  expect((await screen.findByRole('alert')).textContent).toBe('Konverzije nisu učitane.');
  expect(screen.queryByText(/Nema konverzija/)).toBeNull();
  expect(await konverzije({})).toEqual({ greska: 'Neispravan zahtjev.' });
});
