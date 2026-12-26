// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AdminPragoviClient, { pripremiIzvoz } from '@/app/admin-pragovi/AdminPragoviClient.js?lang.jsx';
import { STUDIJI_2025 } from '@/lib/kalkulatorData';

const pisi = vi.fn(() => Promise.resolve());
beforeEach(() => { localStorage.clear(); pisi.mockClear(); vi.stubGlobal('navigator', { clipboard: { writeText: pisi } }); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('prikazuje sve studije iz zajedničkog popisa i izvozi samo izmijenjeni', () => {
  const view = render(<AdminPragoviClient studiji={STUDIJI_2025} />);
  expect(view.container.querySelectorAll('.table-row')).toHaveLength(STUDIJI_2025.length);
  const s = STUDIJI_2025.find((x) => x.studij === 'Farmacija' && x.grad === 'Zagreb');
  const oznaka = `${s.studij}, ${s.fakultet}, ${s.grad}`;
  fireEvent.change(screen.getByLabelText(`Novi prag: ${oznaka}`), { target: { value: '680,5' } });
  fireEvent.click(screen.getByRole('button', { name: 'Izvezi izmjene (1)' }));
  expect(screen.getByRole('alert')).toBeTruthy();
  expect(pisi).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(`Izvor: ${oznaka}`), { target: { value: 'https://www.azvo.hr/pragovi' } });
  fireEvent.click(screen.getByRole('button', { name: 'Izvezi izmjene (1)' }));
  const tekst = pisi.mock.calls[0][0];
  expect(tekst).not.toContain('STUDIJI_2025');
  expect(JSON.parse(tekst)).toEqual([expect.objectContaining({ studij: 'Farmacija', godina: 2026, dosadasnjiPrag2025: s.prag, prag: 680.5, izvor: 'https://www.azvo.hr/pragovi' })]);
});

it('odbija nemoguće pragove i studije kojih nema na popisu', () => {
  const s = STUDIJI_2025[0];
  const id = `2026|${s.studij}|${s.fakultet}|${s.grad}`;
  const izvor = 'https://www.azvo.hr/';
  for (const prag of ['', '0', '1200', 'abc']) expect(pripremiIzvoz({ [id]: { prag, izvor } }, STUDIJI_2025).popis).toEqual([]);
  expect(pripremiIzvoz({ '2026|Nema|X|Y': { prag: '500', izvor } }, STUDIJI_2025).greske).toHaveLength(1);
});

it('popis dobiva samo admin, a u kodu stranice ga nema', async () => {
  const stanje = { user: null, role: null };
  vi.resetModules();
  vi.doMock('next/navigation', () => ({ redirect: (kamo) => { throw new Error(kamo); } }));
  vi.doMock('@/app/admin-pragovi/AdminPragoviClient', () => ({ default: () => null }));
  vi.doMock('@/lib/supabase/server', () => ({ createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: stanje.user } }) },
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: stanje.role && { role: stanje.role } }) }) }) }),
  }) }));
  const { default: Stranica } = await import('@/app/admin-pragovi/page.js?lang.jsx');
  await expect(Stranica()).rejects.toThrow(/^\/prijava\?redirect=\/admin-pragovi$/);
  stanje.user = { id: 'u1' };
  for (stanje.role of [null, 'user', 'editor']) await expect(Stranica()).rejects.toThrow(/^\/$/);
  stanje.role = 'admin';
  expect((await Stranica()).props.studiji).toHaveLength(STUDIJI_2025.length);
  expect(readFileSync('app/admin-pragovi/AdminPragoviClient.js', 'utf8')).not.toMatch(/import .*(kalkulatorData|pragovi2025)/);
});
