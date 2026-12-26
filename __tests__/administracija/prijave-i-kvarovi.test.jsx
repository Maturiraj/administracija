// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), role: 'admin' }))
vi.mock('server-only', () => ({}))
vi.mock('next/navigation', () => ({
  notFound: () => { throw new Error('404') }, redirect: url => { throw new Error(`preusmjeri ${url}`) },
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'a' } } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role: mocks.role } }) }) }) }),
    rpc: mocks.rpc,
  }),
}))
vi.mock('@/app/admin/actions', () => ({ changeWorkspace: vi.fn() }))

import AdminOverview from '@/app/admin/page'

/** Stranica je poslužiteljska komponenta: ploču unutar Suspensea razriješi pa prikaži. */
async function open(params) {
  const page = await AdminOverview({ searchParams: Promise.resolve(params) })
  const suspense = page.props.children.at(-1)
  const { type, props } = suspense.props.children
  return render(await type(props))
}

beforeEach(() => { mocks.role = 'admin'; mocks.rpc.mockReset() })
afterEach(cleanup)

const report = { id: '1', subject: 'mat', source: 'ispit', question_id: '2025_ljeto_A:12', reason: 'media', details: 'Slika se ne vidi <b>', status: 'open', created_at: '2026-12-26T10:00:00Z', open_for_question: 3 }

it('prijave: filtri idu u bazu, a zapis pokazuje predmet, vrstu i poruku', async () => {
  mocks.rpc.mockResolvedValue({ data: { rows: [report] } })
  await open({ tab: 'reports', subject: 'mat', page: '2' })
  expect(mocks.rpc).toHaveBeenCalledWith('admin_question_reports', { subject_filter: 'mat', closed: false, page_number: 2 })
  expect(screen.getByRole('heading', { name: 'Matematika · 2025_ljeto_A:12' })).toBeTruthy()
  expect(screen.getByText(/Slika, zvuk ili formula · Ispit · Otvorena/).textContent).toContain('otvorenih prijava za ovaj zadatak: 3')
  expect(screen.getByText('Slika se ne vidi <b>')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Spremi odluku' })).toBeTruthy()
})

it('zatvorena prijava nema radnju', async () => {
  mocks.rpc.mockResolvedValue({ data: { rows: [{ ...report, status: 'resolved' }] } })
  await open({ tab: 'reports', status: 'zatvoreno' })
  expect(mocks.rpc.mock.calls[0][1].closed).toBe(true)
  expect(screen.queryByRole('button', { name: 'Spremi odluku' })).toBeNull()
})

it('kvarovi: do 30 dana, 25 po stranici', async () => {
  const row = { origin: 'posluzitelj', route: '/api/sim/[subject]/grade', name: 'TypeError', message: '', location: 'a.js:1:2', count: 1200, first_seen: '2026-12-25T10:00:00Z', last_seen: '2026-12-26T10:00:00Z' }
  mocks.rpc.mockResolvedValue({ data: { rows: Array.from({ length: 26 }, (_, i) => ({ ...row, fingerprint: `f${i}` })) } })
  await open({ tab: 'errors', days: '90' })
  expect(mocks.rpc).toHaveBeenCalledWith('admin_error_groups', { period_days: 30, page_number: 0 })
  expect(screen.getAllByRole('heading', { name: 'TypeError: poruka nije spremljena' })).toHaveLength(25)
  expect(screen.getAllByText(/Poslužitelj · \/api\/sim\/\[subject\]\/grade · zabilježeno 1\.200×/)).toHaveLength(25)
  expect(screen.getByRole('link', { name: 'Sljedeća' }).getAttribute('href')).toBe('/admin?tab=errors&days=30&page=1')
})

it('bez migracije piše da podaci nisu dostupni, a bez ovlasti nema stranice', async () => {
  mocks.rpc.mockResolvedValue({ error: { code: 'PGRST202' } })
  await open({ tab: 'errors' })
  expect(screen.getByRole('status').textContent).toContain('nisu dostupni')
  mocks.rpc.mockResolvedValue({ error: { code: '42501' } })
  await expect(open({ tab: 'reports' })).rejects.toThrow('404')
  mocks.role = 'user'
  await expect(open({ tab: 'reports' })).rejects.toThrow('404')
})
