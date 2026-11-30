'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Row = {
  rank: number
  name: string
  public_slug: string
  grad_year: number | null
  positions: string[] | null
  state: string | null
  diq_score: number
  is_active: boolean
  best_exit_velo: number | null
  best_fb_velo: number | null
  best_sixty: number | null
}

const NAVY = '#042C53'

export default function RankingsPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [signedIn, setSignedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const { data: sess } = await supabase.auth.getSession()
        const isIn = !!sess.session
        setSignedIn(isIn)
        const { data, error: err } = await supabase.rpc('get_rankings', { p_limit: isIn ? 50 : 5 })
        if (err) throw err
        setRows((data ?? []) as Row[])
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '32px 16px 64px', fontFamily: '-apple-system, system-ui, Segoe UI, Roboto, sans-serif', color: '#1a1a1a' }}>
      <a href="/" style={{ color: NAVY, fontSize: 14, textDecoration: 'none' }}>&larr; Diamond IQ Baseball</a>
      <h1 style={{ color: NAVY, fontSize: 30, margin: '16px 0 12px' }}>Top Players</h1>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <a href="/rankings" style={{ padding: '8px 16px', borderRadius: 999, fontSize: 14, fontWeight: 600, textDecoration: 'none', border: `1px solid ${NAVY}`, background: NAVY, color: '#fff' }}>Players</a>
        <a href="/rankings/teams" style={{ padding: '8px 16px', borderRadius: 999, fontSize: 14, fontWeight: 600, textDecoration: 'none', border: `1px solid ${NAVY}`, background: '#fff', color: NAVY }}>Teams</a>
      </div>
      <p style={{ color: '#73726c', fontSize: 14, margin: '0 0 24px', lineHeight: 1.5 }}>
        Ranked by Diamond IQ score. Only players who chose a public profile and have been active in the last 180 days appear in the public top 5.
      </p>

      {loading && <p style={{ color: '#73726c' }}>Loading rankings...</p>}
      {error && <p style={{ color: '#a32d2d' }}>The rankings could not be loaded right now. Please try again in a moment.</p>}

      {!loading && !error && rows.length === 0 && (
        <p style={{ color: '#73726c' }}>No players to show yet.</p>
      )}

      {rows.map((r) => (
        <a key={r.public_slug} href={`/player/${r.public_slug}`}
          style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', marginBottom: 10, background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 12, textDecoration: 'none', color: 'inherit', opacity: r.is_active ? 1 : 0.65 }}>
          <div style={{ width: 36, textAlign: 'center', fontSize: 20, fontWeight: 700, color: NAVY }}>{r.rank}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 600 }}>
              {r.name}
              {!r.is_active && <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 500, color: '#73726c', border: '1px solid #ccc', borderRadius: 6, padding: '1px 6px' }}>Inactive</span>}
            </div>
            <div style={{ fontSize: 13, color: '#73726c', marginTop: 2 }}>
              {[r.grad_year ? `Class of ${r.grad_year}` : null, (r.positions ?? []).join(', ') || null, r.state].filter(Boolean).join(' · ')}
            </div>
            {(r.best_exit_velo || r.best_fb_velo || r.best_sixty) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {[
                  r.best_exit_velo ? `Exit Velo ${Number(r.best_exit_velo).toFixed(1)} mph` : null,
                  r.best_fb_velo ? `FB ${Number(r.best_fb_velo).toFixed(1)} mph` : null,
                  r.best_sixty ? `60 yd ${Number(r.best_sixty).toFixed(2)} s` : null,
                ].filter(Boolean).map((t) => (
                  <span key={String(t)} style={{ fontSize: 12, color: NAVY, background: '#eef3f9', borderRadius: 6, padding: '2px 8px' }}>{t}</span>
                ))}
                <span style={{ fontSize: 11, color: '#73726c', alignSelf: 'center' }}>verified</span>
              </div>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: NAVY }}>{Number(r.diq_score).toFixed(1)}</div>
            <div style={{ fontSize: 11, color: '#73726c' }}>DIQ</div>
          </div>
        </a>
      ))}

      {!loading && !error && !signedIn && (
        <div style={{ marginTop: 24, padding: 20, background: '#f4f7fb', borderRadius: 12, textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: NAVY, marginBottom: 6 }}>Want to see the full rankings?</div>
          <div style={{ fontSize: 14, color: '#555', marginBottom: 14 }}>Sign in to see more players, or get the app and create your own profile.</div>
          <a href="/signin?next=/rankings" style={{ display: 'inline-block', background: NAVY, color: '#fff', padding: '10px 18px', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600, marginRight: 8 }}>Sign in</a>
          <a href="/#access" style={{ display: 'inline-block', border: `1px solid ${NAVY}`, color: NAVY, padding: '10px 18px', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>Get the App</a>
        </div>
      )}
    </main>
  )
}
