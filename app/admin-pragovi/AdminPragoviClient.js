'use client'

import { useMemo, useState } from 'react'
import { useClientState } from '@/lib/hooks/useClientState'

// Popis studija dolazi iz modula kalkulator. Ovdje se spremaju samo izmjene,
// pa izvoz ne može obrisati studije koji nisu mijenjani.
const LS_IZMJENE = 'admin_pragovi_izmjene'
const GODINE = ['2025', '2026']
const kljucStudija = (s) => [s.studij, s.fakultet, s.grad].join('|')

const CSS = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#07090f;--s1:#0e1220;--s2:#141828;--s3:#1a1f30;--blue:#4b7bff;--violet:#7c5cfc;--gold:#e9b446;--green:#3ecf6e;--red:#f05c5c;--txt:#e8ecf8;--muted:#7b82a0;--border:#1e2440}
html,body{background:var(--bg);color:var(--txt);font-family:'DM Sans',system-ui,sans-serif}
a{color:var(--blue);text-decoration:none}
nav{position:sticky;top:0;z-index:100;background:rgba(7,9,15,.9);border-bottom:1px solid var(--border);padding:0 28px;height:56px;display:flex;align-items:center;justify-content:space-between;backdrop-filter:blur(16px)}
.nav-brand{display:flex;align-items:center;gap:8px;font-weight:800;font-size:15px}
.nav-dot{width:7px;height:7px;border-radius:50%;background:var(--blue);box-shadow:0 0 10px var(--blue)}
.nav-badge{padding:2px 10px;border-radius:999px;background:rgba(240,92,92,.15);border:1px solid rgba(240,92,92,.3);font-size:10px;font-weight:700;color:var(--red);letter-spacing:.08em;text-transform:uppercase}
.wrap{max-width:1100px;margin:0 auto;padding:32px 24px}
.page-title{font-size:28px;font-weight:800;margin-bottom:4px}
.page-sub{font-size:14px;color:var(--muted);margin-bottom:32px}
.stats-row{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:32px}
@media(max-width:700px){.stats-row{grid-template-columns:1fr 1fr}}
.stat-card{background:var(--s1);border:1px solid var(--border);border-radius:14px;padding:18px 20px}
.stat-val{font-size:28px;font-weight:800;color:var(--blue);line-height:1}
.stat-lbl{font-size:12px;color:var(--muted);margin-top:4px}
.controls{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px;align-items:center}
.search-box{flex:1;min-width:220px;padding:10px 14px;background:var(--s2);border:1px solid var(--border);border-radius:10px;color:var(--txt);font-size:14px;font-family:inherit}
.search-box:focus{outline:none;border-color:var(--blue)}
.btn{padding:9px 18px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;transition:all .15s;border:none}
.btn-green{background:linear-gradient(135deg,var(--green),#2dcfbe);color:#fff}
.btn-green:hover{opacity:.88}
.btn-ghost{background:transparent;border:1px solid var(--border);color:var(--muted)}
.btn-ghost:hover{border-color:var(--txt);color:var(--txt)}
.btn-danger{background:rgba(240,92,92,.12);border:1px solid rgba(240,92,92,.3);color:var(--red)}
.btn-danger:hover{background:rgba(240,92,92,.2)}
.year-select{padding:9px 14px;background:var(--s2);border:1px solid var(--border);border-radius:10px;color:var(--txt);font-family:inherit;font-size:13px;font-weight:600;cursor:pointer}
.table-wrap{background:var(--s1);border:1px solid var(--border);border-radius:16px;overflow:hidden}
.table-header{display:grid;grid-template-columns:2fr 1fr 1fr 1fr 2fr 60px;padding:10px 16px;background:var(--s2);border-bottom:1px solid var(--border);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);gap:8px}
.table-row{display:grid;grid-template-columns:2fr 1fr 1fr 1fr 2fr 60px;padding:10px 16px;border-bottom:1px solid rgba(255,255,255,.04);gap:8px;align-items:center;transition:background .15s}
.table-row:last-child{border-bottom:none}
.table-row:hover{background:var(--s2)}
.table-row.edited{background:rgba(233,180,70,.06);border-left:3px solid var(--gold)}
.cell-studij{font-size:13px;font-weight:600;color:var(--txt);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cell-grad{font-size:12px;color:var(--muted)}
.cell-input{width:100%;padding:6px 8px;background:var(--s2);border:1px solid var(--border);border-radius:7px;color:var(--txt);font-size:13px;font-weight:600;font-family:inherit;text-align:center}
.cell-input:focus{outline:none;border-color:var(--gold)}
.cell-input.changed{border-color:var(--gold);background:rgba(233,180,70,.08)}
.cell-trend{font-size:11px;font-weight:700;padding:2px 8px;border-radius:6px;text-align:center}
.cell-trend.up{background:rgba(240,92,92,.12);color:var(--red)}
.cell-trend.down{background:rgba(62,207,110,.12);color:var(--green)}
.cell-trend.flat{background:rgba(123,130,160,.1);color:var(--muted)}
.cell-actions{display:flex;gap:4px;justify-content:flex-end}
.action-btn{padding:4px 8px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;border:none;transition:all .15s}
.action-reset{background:rgba(255,255,255,.06);color:var(--muted)}
.action-reset:hover{background:rgba(255,255,255,.12);color:var(--txt)}
.toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);padding:12px 20px;border-radius:12px;font-size:13px;font-weight:600;z-index:9999;animation:slideUp .25s ease;white-space:nowrap}
.toast.success{background:rgba(62,207,110,.15);border:1px solid rgba(62,207,110,.35);color:var(--green)}
.toast.error{background:rgba(240,92,92,.12);border:1px solid rgba(240,92,92,.3);color:var(--red)}
@keyframes slideUp{from{opacity:0;transform:translateX(-50%) translateY(10px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
.export-section{margin-top:28px;padding:20px;background:var(--s1);border:1px solid var(--border);border-radius:16px}
.export-title{font-size:14px;font-weight:700;margin-bottom:8px;color:var(--txt)}
.export-sub{font-size:12px;color:var(--muted);margin-bottom:14px;line-height:1.6}
.code-box{background:var(--s2);border:1px solid var(--border);border-radius:10px;padding:14px;font-family:monospace;font-size:12px;color:var(--txt);overflow-x:auto;white-space:pre;max-height:300px;overflow-y:auto;line-height:1.6}
@media(max-width:760px){.table-header{display:none}.table-row{grid-template-columns:1fr 1fr}.cell-izvor{grid-column:1/-1}}
`

export function pripremiIzvoz(izmjene, studiji, datum = new Date().toISOString().slice(0, 10)) {
  const popis = []
  const greske = []
  for (const [id, { prag, izvor }] of Object.entries(izmjene)) {
    const [godina, ...ostatak] = id.split('|')
    const studij = studiji.find((s) => kljucStudija(s) === ostatak.join('|'))
    const naziv = studij ? `${studij.studij} (${studij.grad}), ${godina}.` : `${ostatak.join(', ')}, ${godina}.`
    const broj = Number(String(prag ?? '').replace(',', '.'))
    if (!studij) greske.push(`${naziv}: studija više nema na popisu`)
    else if (!(broj > 0 && broj <= 1000)) greske.push(`${naziv}: prag mora biti između 0 i 1000`)
    else if (!/^https?:\/\/\S+$/.test(izvor?.trim() ?? '')) greske.push(`${naziv}: nedostaje poveznica na službeni izvor`)
    else popis.push({
      studij: studij.studij, fakultet: studij.fakultet, grad: studij.grad, godina: Number(godina),
      dosadasnjiPrag2025: studij.prag, prag: broj, izvor: izvor.trim(), provjereno: datum,
    })
  }
  return { popis, greske }
}

/** Popis s pragovima šalje page.js tek nakon provjere admina, pa ga nema u kodu stranice. */
export default function AdminPragoviClient({ studiji }) {
  const [izmjene, setIzmjene] = useClientState(() => {
    try {
      const spremljeno = JSON.parse(localStorage.getItem(LS_IZMJENE) || '{}')
      return spremljeno && typeof spremljeno === 'object' && !Array.isArray(spremljeno) ? spremljeno : {}
    } catch { return {} }
  }, {})
  const [godina, setGodina] = useState('2026')
  const [search, setSearch] = useState('')
  const [samoIzmjene, setSamoIzmjene] = useState(false)
  const [izvoz, setIzvoz] = useState(null)
  const [toast, setToast] = useState(null)

  const broj = Object.keys(izmjene).length
  const redovi = useMemo(() => {
    const q = search.toLowerCase().trim()
    return studiji.filter((s) =>
      (!q || `${s.studij} ${s.fakultet} ${s.grad}`.toLowerCase().includes(q))
      && (!samoIzmjene || izmjene[`${godina}|${kljucStudija(s)}`]))
  }, [studiji, search, samoIzmjene, izmjene, godina])

  function poruka(message, type = 'success') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  function spremi(sljedece) {
    setIzmjene(sljedece)
    setIzvoz(null)
    try { localStorage.setItem(LS_IZMJENE, JSON.stringify(sljedece)) } catch { poruka('Izmjene nisu spremljene u pregledniku', 'error') }
  }

  function promijeni(id, polje, vrijednost) {
    const red = { prag: '', izvor: '', ...izmjene[id], [polje]: vrijednost }
    const sljedece = { ...izmjene, [id]: red }
    if (!String(red.prag).trim() && !red.izvor.trim()) delete sljedece[id]
    spremi(sljedece)
  }

  function ukloni(id) {
    const sljedece = { ...izmjene }
    delete sljedece[id]
    spremi(sljedece)
  }

  function izvezi() {
    const rezultat = pripremiIzvoz(izmjene, studiji)
    setIzvoz(rezultat)
    if (rezultat.greske.length || !rezultat.popis.length) return
    navigator.clipboard.writeText(JSON.stringify(rezultat.popis, null, 2)).then(
      () => poruka('Popis izmjena je kopiran'),
      () => poruka('Kopiranje nije uspjelo', 'error')
    )
  }

  return (
    <>
      <style>{CSS}</style>

      <nav>
        <div className="nav-brand"><div className="nav-dot" />maturiraj.hr<span className="nav-badge">Admin</span></div>
        <button className="btn btn-green" onClick={izvezi} disabled={!broj}>Izvezi izmjene ({broj})</button>
      </nav>

      <div className="wrap">
        <h1 className="page-title">Upisni pragovi</h1>
        <div className="page-sub">
          Popis od {studiji.length} studija dolazi iz modula <code>kalkulator</code>. Upiši nove pragove i službeni izvor. Izvoz sadrži samo izmjene.
        </div>

        <div className="controls">
          <input className="search-box" placeholder="Pretraži studij, fakultet ili grad" aria-label="Pretraži studije" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="year-select" aria-label="Godina unosa" value={godina} onChange={(e) => setGodina(e.target.value)}>
            {GODINE.map((g) => <option key={g} value={g}>{g === '2025' ? '2025. (ispravak)' : `${g}. (unos)`}</option>)}
          </select>
          <button className="btn btn-ghost" aria-pressed={samoIzmjene} onClick={() => setSamoIzmjene((v) => !v)}>{samoIzmjene ? 'Prikaži sve' : 'Samo izmjene'}</button>
          <button className="btn btn-danger" disabled={!broj} onClick={() => { if (window.confirm(`Obrisati sve izmjene (${broj})?`)) spremi({}) }}>Obriši izmjene</button>
        </div>

        {izvoz && (
          <div className="export-section" style={{ marginBottom: 20 }}>
            {izvoz.greske.length > 0 ? (
              <>
                <div className="export-title" role="alert">Izvoz nije napravljen. Ispravi:</div>
                <ul className="export-sub">{izvoz.greske.map((g) => <li key={g}>{g}</li>)}</ul>
              </>
            ) : (
              <>
                <div className="export-title">Izmjene za modul kalkulator</div>
                <div className="export-sub">Ovo je popis izmjena, a ne cijeli popis studija. U <code>lib/kalkulatorData.js</code> promijeni samo navedene studije.</div>
                <div className="code-box">{JSON.stringify(izvoz.popis, null, 2)}</div>
              </>
            )}
          </div>
        )}

        <div className="table-wrap">
          <div className="table-header"><div>Studij</div><div>Grad</div><div>Prag 2025.</div><div>Novi prag {godina}.</div><div>Službeni izvor (URL)</div><div /></div>
          {redovi.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--muted)', fontSize: 14 }}>Nema rezultata.</div>
          ) : redovi.map((s) => {
            const id = `${godina}|${kljucStudija(s)}`
            const izmjena = izmjene[id]
            return (
              <div key={id} className={`table-row ${izmjena ? 'edited' : ''}`}>
                <div className="cell-studij" title={s.studij}>{s.studij}<div className="cell-grad">{s.fakultet}</div></div>
                <div className="cell-grad">{s.grad}</div>
                <div style={{ fontSize: 13 }}>{String(s.prag).replace('.', ',')}</div>
                <input className={`cell-input ${izmjena ? 'changed' : ''}`} inputMode="decimal" placeholder="—" aria-label={`Novi prag: ${s.studij}, ${s.fakultet}, ${s.grad}`} value={izmjena?.prag ?? ''} onChange={(e) => promijeni(id, 'prag', e.target.value)} />
                <input className="cell-input cell-izvor" type="url" placeholder="https://" aria-label={`Izvor: ${s.studij}, ${s.fakultet}, ${s.grad}`} value={izmjena?.izvor ?? ''} onChange={(e) => promijeni(id, 'izvor', e.target.value)} />
                <div className="cell-actions">{izmjena && <button className="action-btn action-reset" onClick={() => ukloni(id)} aria-label={`Poništi izmjenu: ${s.studij}, ${s.grad}`}>↺</button>}</div>
              </div>
            )
          })}
        </div>
      </div>

      {toast ? <div className={`toast ${toast.type}`} role="status">{toast.message}</div> : null}
    </>
  )
}
