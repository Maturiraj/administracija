// Red bez praga se ne primjenjuje: praznina u izvoru ne smije obrisati potvrđen prag.
export const zaPrimjenu = (r) => (r.diff_status === 'new' || r.diff_status === 'changed') && !!r.studij_id && r.prag != null

/** Isto pravilo kao uvoz na poslužitelju: bez praga nema promjene, a druga praznina nije promjena. */
export function usporediPrag(postojeci, red) {
  if (red.prag == null) return { diff_status: 'unchanged', diff_delta: null }
  if (!postojeci) return { diff_status: 'new', diff_delta: null }
  const delta = {}
  for (const k of ['prag', 'prijavljenih', 'upisanih']) {
    if (red[k] != null && red[k] !== postojeci[k]) delta[k] = { old: postojeci[k] ?? null, new: red[k] }
  }
  return Object.keys(delta).length ? { diff_status: 'changed', diff_delta: delta } : { diff_status: 'unchanged', diff_delta: null }
}
