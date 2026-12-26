// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const mocks = vi.hoisted(() => ({ rpc: vi.fn(async () => ({ error: null })) }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ rpc: mocks.rpc }) }))

import Workspace from '@/app/admin/Workspace'
import { changeWorkspace } from '@/app/admin/actions'

afterEach(() => { cleanup(); mocks.rpc.mockClear() })

const id = '22222222-2222-4222-8222-222222222222'
const change = (expected, role) => {
  const form = new FormData()
  for (const [k, v] of Object.entries({ id, expected, role, reason: 'test' })) form.set(k, v)
  return changeWorkspace('role.set', null, form)
}
const row = (rowId, role) => ({ id: rowId, email: `${role}@example.com`, created_at: '2026-12-01T00:00:00Z', confirmed_at: '2026-12-01T00:00:00Z', role })

describe('uloga »Urednik«', () => {
  it('ne dodjeljuje se', async () => {
    for (const [expected, role] of [['user', 'editor'], ['user', 'admin'], ['editor', 'admin']]) {
      expect((await change(expected, role)).error).toBeTruthy()
    }
    expect(mocks.rpc).not.toHaveBeenCalled()
  })

  it('postojeći urednik može se vratiti na korisnika', async () => {
    expect(await change('editor', 'user')).toEqual({ success: true })
    expect(mocks.rpc).toHaveBeenCalledWith('admin_workspace_change', {
      action_name: 'role.set', input: { id, role: 'user', expected: 'editor', reason: 'test' },
    })
  })

  it('u popisu računa nije među ponuđenim ulogama', () => {
    render(<Workspace panel="users" actorId="ja" filters={{ q: '', page: 1 }} hasNext={false}
      data={{ canManageRoles: true, rows: [row('a', 'user'), row('b', 'editor')] }} />)
    expect(screen.getAllByText('Promijeni ulogu')).toHaveLength(1)
    expect([...document.querySelectorAll('select[name="role"] option')].map(o => o.value)).toEqual(['user'])
    expect(screen.getByText('Urednik')).toBeTruthy()
  })
})
