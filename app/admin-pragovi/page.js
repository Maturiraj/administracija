import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { STUDIJI_2025 } from '@/lib/kalkulatorData'
import AdminPragoviClient from './AdminPragoviClient'

export default async function AdminPragoviPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/prijava?redirect=/admin-pragovi')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    redirect('/')
  }

  return <AdminPragoviClient studiji={STUDIJI_2025} />
}
