'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

// Next u produkciji skriva poruke bačenih grešaka, pa se greška vraća kao podatak.
// Akcije se mogu pozvati i mimo stranice, pa svaka sama provjerava ulogu.
async function zaAdmina(posao) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { greska: 'Nema pristupa.' }
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return { greska: 'Nema pristupa.' }
  return posao(createAdminClient())
}

/** Popis studija za ručno povezivanje. */
export async function popisStudija() {
  return zaAdmina(async (db) => {
    const { data, error } = await db.from('studiji_view').select('id, naziv, fak_short, fak_name').order('fak_short')
    return error ? { greska: 'Popis studija nije učitan.' } : { podaci: data }
  })
}

/** Prag zapisan u bazi za studij i godinu, ili null. */
export async function zapisaniPrag(studijId, godina) {
  return zaAdmina(async (db) => {
    if (typeof studijId !== 'string' || !/^[a-z0-9_-]{1,64}$/i.test(studijId) || !Number.isInteger(godina)) return { greska: 'Neispravan zahtjev.' }
    const { data, error } = await db.from('pragovi').select('prag, prijavljenih, upisanih').eq('studij_id', studijId).eq('godina', godina).maybeSingle()
    return error ? { greska: 'Prag nije učitan.' } : { podaci: data }
  })
}
