'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

// Akcije se mogu pozvati i mimo stranice, pa svaka sama provjerava ulogu.
async function bazaZaAdmina() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Nema pristupa.')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') throw new Error('Nema pristupa.')
  return createAdminClient()
}

/** Popis studija za ručno povezivanje. */
export async function popisStudija() {
  const db = await bazaZaAdmina()
  const { data, error } = await db.from('studiji_view').select('id, naziv, fak_short, fak_name').order('fak_short')
  if (error) throw new Error('Popis studija nije učitan.')
  return data ?? []
}

/** Prag zapisan u bazi za studij i godinu, ili null. */
export async function zapisaniPrag(studijId, godina) {
  const db = await bazaZaAdmina()
  if (typeof studijId !== 'string' || !/^[a-z0-9_-]{1,64}$/i.test(studijId) || !Number.isInteger(godina)) throw new Error('Neispravan zahtjev.')
  const { data, error } = await db.from('pragovi').select('prag, prijavljenih, upisanih').eq('studij_id', studijId).eq('godina', godina).maybeSingle()
  if (error) throw new Error('Prag nije učitan.')
  return data
}
