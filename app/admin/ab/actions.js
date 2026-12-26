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

/** Eksperimenti s brojem dodjela po varijanti. Dodjele drugih korisnika ne vidi ni admin izravno. */
export async function eksperimenti() {
  return zaAdmina(async (db) => {
    const { data, error } = await db.from('ab_experiments').select('*').order('created_at', { ascending: false })
    if (error) return { greska: 'Eksperimenti nisu učitani.' }
    const brojanja = await Promise.all(data.flatMap((e) => e.variants.map((v) =>
      db.from('ab_assignments').select('id', { count: 'exact', head: true }).eq('experiment_id', e.id).eq('variant', v))))
    if (brojanja.some((b) => b.error)) return { greska: 'Dodjele nisu učitane.' }
    let i = 0
    return { podaci: data.map((e) => ({ ...e, dodjele: Object.fromEntries(e.variants.map((v) => [v, brojanja[i++].count ?? 0])) })) }
  })
}

/** Zadnjih 500 konverzija jednog eksperimenta. */
export async function konverzije(id) {
  return zaAdmina(async (db) => {
    if (typeof id !== 'string' || !/^[a-z0-9_-]{1,64}$/i.test(id)) return { greska: 'Neispravan zahtjev.' }
    const { data, error } = await db.from('analytics_events').select('meta, created_at')
      .eq('event_name', 'ab_conversion').contains('meta', { experiment: id })
      .order('created_at', { ascending: false }).limit(500)
    return error ? { greska: 'Konverzije nisu učitane.' } : { podaci: data }
  })
}
