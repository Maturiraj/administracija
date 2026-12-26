// Red bez praga se ne primjenjuje: praznina u izvoru ne smije obrisati potvrđen prag.
export const zaPrimjenu = (r) => (r.diff_status === 'new' || r.diff_status === 'changed') && !!r.studij_id && r.prag != null
