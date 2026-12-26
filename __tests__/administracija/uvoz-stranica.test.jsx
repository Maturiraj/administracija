// @vitest-environment happy-dom
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Stranica from '@/app/admin/prijemni/page.js?lang.jsx';
import { usporediPrag, zaPrimjenu } from '@/app/admin/prijemni/zaPrimjenu';

const m = vi.hoisted(() => ({ redci: [], rpc: vi.fn(), upis: vi.fn(), greska: null, router: { replace: vi.fn() } }));
vi.mock('next/navigation', () => ({ useRouter: () => m.router }));
vi.mock('@/app/admin/prijemni/actions', () => ({ popisStudija: async () => ({ podaci: [{ id: 's1', naziv: 'Studij', fak_short: 'F' }] }), zapisaniPrag: async () => ({ podaci: { prag: 654 } }) }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({
  auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
  rpc: m.rpc,
  from: (t) => {
    const data = { profiles: { role: 'admin' }, scraper_runs: [{ id: 'r1', source: 'azvo', status: 'success', started_at: '2026-12-26T00:00:00Z' }], pragovi_staging: m.redci }[t];
    const c = { select: () => c, order: () => c, limit: () => c, eq: () => c, update: (x) => { m.upis(x); return { eq: async () => ({ error: m.greska }) }; }, single: async () => ({ data }), then: (ok) => ok({ data }) };
    return c;
  },
}) }));
const red = (id, x) => ({ id, run_id: 'r1', studij_id: 's1', godina: 2025, prag: 600, diff_status: 'changed', fakultet_hint: 'F', studij_hint: id, ...x });
beforeEach(() => { vi.clearAllMocks(); m.greska = null; m.rpc.mockResolvedValue({ data: { applied: 0, failed: 1, errors: [{ error: 'Row has no threshold' }] }, error: null }); vi.stubGlobal('confirm', () => true); vi.stubGlobal('alert', vi.fn()); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('red bez praga nije za primjenu', () => {
  expect(zaPrimjenu(red('a'))).toBe(true);
  expect(zaPrimjenu(red('a', { prag: 0 }))).toBe(true);
  for (const x of [{ prag: null }, { prag: undefined }, { studij_id: null }, { diff_status: 'pending' }]) expect(zaPrimjenu(red('a', x))).toBe(false);
});

it('„odaberi sve” i primjena preskaču red bez praga', async () => {
  m.redci = [red('dobar'), red('prazan', { prag: null })];
  render(<Stranica />);
  fireEvent.click(await screen.findByText(/azvo/i));
  await screen.findByText(/Bez praga, ne primjenjuje se/);
  fireEvent.click(screen.getByLabelText('Odaberi sve primjenjive (1)'));
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Primijeni odabrane/ })); });
  expect(m.rpc).toHaveBeenCalledExactlyOnceWith('apply_staging_batch', { p_ids: ['dobar'] });
  expect(alert.mock.calls.at(-1)[0]).toContain('Row has no threshold');
});

it('ručno povezan red bez praga ne postaje promjena, a neuspio upis se vidi', async () => {
  m.redci = [red('prazan', { prag: null, studij_id: null, diff_status: 'unmatched' })];
  m.greska = { message: 'veza' };
  const { container } = render(<Stranica />);
  fireEvent.click(await screen.findByText(/azvo/i));
  await screen.findByText(/Bez praga/);
  await act(async () => { fireEvent.change(container.querySelector('select'), { target: { value: 's1' } }); });
  expect(m.upis).toHaveBeenCalledExactlyOnceWith({ studij_id: 's1', diff_status: 'unchanged', diff_delta: null });
  expect(alert).toHaveBeenCalledWith('Red nije povezan: veza');
});

it('usporedba prati uvoz: broj prijavljenih je promjena, a praznina nije', () => {
  const postojeci = { prag: 654, prijavljenih: 900, upisanih: null };
  expect(usporediPrag(postojeci, { prag: 654, prijavljenih: 950, upisanih: null })).toEqual({ diff_status: 'changed', diff_delta: { prijavljenih: { old: 900, new: 950 } } });
  expect(usporediPrag(postojeci, { prag: 654, prijavljenih: null }).diff_status).toBe('unchanged');
  expect(usporediPrag(null, { prag: 0 }).diff_status).toBe('new');
  expect(usporediPrag(null, { prag: null, upisanih: 3 }).diff_status).toBe('unchanged');
});

it('prag i promjena pišu se s decimalnim zarezom', async () => {
  m.redci = [red('a', { prag: 654.3, diff_delta: { prag: { old: null, new: 654.3 } } })];
  const { container } = render(<Stranica />);
  fireEvent.click(await screen.findByText(/azvo/i));
  expect(await screen.findAllByText('654,3')).toHaveLength(2);
  expect(container.textContent).not.toContain('654.3');
});
