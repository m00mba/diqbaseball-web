'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Team = {
  rank: number
  name: string
  state: string | null
  classification: string | null
  age_group: string | null
  record_w: number | null
  record_l: number | null
  maxpreps_rank: number | null
  diq_team_score: number
}
type Filters = { state: string[]; classification: string[]; age_group: string[] }

const NAVY = '#042C53'
const selectStyle = { padding: '8px 10px', borderRadius: 8, border: '1px solid #ccc', fontSize: 14, background: '#fff' } as const

export default function TeamRankingsPage() {
  const [kind, setKind] = useState<'hs' | 'travel'>('hs')
  const [stateF, setStateF] = useState('')
  const [classF, setClassF] = useState('')
  const [ageF, setAgeF] = useState('')
  const [filters, setFilters] = useState<Filters>({ state: [], classification: [], age_group: [] })
  const [teams, setTeams] = useState<Team[]>([])
  const [signedIn, setSignedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }: { data: { session: unknown } }) => setSignedIn(!!data.session))
  }, [])

  useEffect(() => {
    setStateF(''); setClassF(''); setAgeF('')
    supabase.rpc('get_team_ranking_filters', { p_kind: kind }).then(({ data }: { data: unknown }) => {
      const f: Filters = { state: [], classification: [], age_group: [] }
      ;((data ?? []) as { field: keyof Filters; value: string }[]).forEach((r) => { if (f[r.field]) f[r.field].push(r.value) })
      setFilters(f)
    })
  }, [kind])

  useEffect(() => {
    async function load() {
      setLoading(true); setError(false)
      try {
        const { data, error: err } = await supabase.rpc('get_team_rankings', {
          p_kind: kind,
          p_state: stateF || null,
          p_class: classF || null,
          p_age: ageF || null,
          p_limit: signedIn ? 50 : 5,
        })
        if (err) throw err
        setTeams((data ?? []) as Team[])
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [kind, stateF, classF, ageF, signedIn])

  const tab = (active: boolean) => ({
    padding: '8px 16px', borderRadius: 999, fontSize: 14, fontWeight: 600, cursor: 'pointer', textDecoration: 'none',
    border: `1px solid ${NAVY}`, background: active ? NAVY : '#fff', color: active ? '#fff' : NAVY,
  }) as const

  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '32px 16px 64px', fontFamily: '-apple-system, system-ui, Segoe UI, Roboto, sans-serif', color: '#1a1a1a' }}>
      <a href="/" style={{ color: NAVY, fontSize: 14, textDecoration: 'none' }}>&larr; Diamond IQ Baseball</a>
      <h1 style={{ color: NAVY, fontSize: 30, margin: '16px 0 12px' }}>Top Teams</h1>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <a href="/rankings" style={tab(false)}>Players</a>
        <a href="/rankings/teams" style={tab(true)}>Teams</a>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button onClick={() => setKind('hs')} style={{ ...tab(kind === 'hs'), fontWeight: 500 }}>High school</button>
        <button onClick={() => setKind('travel')} style={{ ...tab(kind === 'travel'), fontWeight: 500 }}>Travel</button>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        <select value={stateF} onChange={(e) => setStateF(e.target.value)} style={selectStyle}>
          <option value="">All states</option>
          {filters.state.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {kind === 'hs' && (
          <select value={classF} onChange={(e) => setClassF(e.target.value)} style={selectStyle}>
            <option value="">All classes</option>
            {filters.classification.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        {kind === 'travel' && (
          <select value={ageF} onChange={(e) => setAgeF(e.target.value)} style={selectStyle}>
            <option value="">All ages</option>
            {filters.age_group.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        )}
      </div>

      {loading && <p style={{ color: '#73726c' }}>Loading rankings...</p>}
      {error && <p style={{ color: '#a32d2d' }}>The rankings could not be loaded right now. Please try again in a moment.</p>}
      {!loading && !error && teams.length === 0 && <p style={{ color: '#73726c' }}>No teams to show for this filter.</p>}

      {teams.map((t) => (
        <div key={t.rank + t.name} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', marginBottom: 10, background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 12 }}>
          <div style={{ width: 36, textAlign: 'center', fontSize: 20, fontWeight: 700, color: NAVY }}>{t.rank}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{t.name}</div>
            <div style={{ fontSize: 13, color: '#73726c', marginTop: 2 }}>
              {[t.state, t.classification ? `Class ${t.classification}` : null, t.age_group, t.record_w !== null ? `${t.record_w}-${t.record_l ?? 0}` : null,
                t.maxpreps_rank ? `MaxPreps #${t.maxpreps_rank} in class` : null].filter(Boolean).join(' · ')}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: NAVY }}>{Number(t.diq_team_score).toFixed(1)}</div>
            <div style={{ fontSize: 11, color: '#73726c' }}>DIQ</div>
          </div>
        </div>
      ))}

      {!loading && !error && !signedIn && (
        <div style={{ marginTop: 24, padding: 20, background: '#f4f7fb', borderRadius: 12, textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: NAVY, marginBottom: 6 }}>Want to see the full rankings?</div>
          <div style={{ fontSize: 14, color: '#555', marginBottom: 14 }}>Sign in to see more teams, or get the app.</div>
          <a href="/login" style={{ display: 'inline-block', background: NAVY, color: '#fff', padding: '10px 18px', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600, marginRight: 8 }}>Sign in</a>
          <a href="/#access" style={{ display: 'inline-block', border: `1px solid ${NAVY}`, color: NAVY, padding: '10px 18px', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>Get the App</a>
        </div>
      )}

      <p style={{ marginTop: 28, fontSize: 12, color: '#73726c', lineHeight: 1.5 }}>
        The Diamond IQ team score combines each team&apos;s ranking, win percentage and classification level. For high school teams it also counts the verified exit velocity of their Diamond IQ players. Rankings are from MaxPreps. MaxPreps is a trademark of its owner and is not affiliated with Diamond IQ Baseball.
      </p>
    </main>
  )
}
