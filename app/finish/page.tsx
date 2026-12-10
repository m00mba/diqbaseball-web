'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const NAVY = '#042C53'
const ROLES = [
  { role: 'player', label: "I'm a player", note: 'Build a recruiting profile and track your numbers.' },
  { role: 'coach', label: "I'm a coach", note: 'Manage rosters and find players.' },
  { role: 'scout', label: "I'm a scout", note: 'Discover and follow players.' },
  { role: 'facility', label: 'I run a facility', note: 'Verify athletes and list your sessions.' },
  { role: 'parent', label: "I'm a parent", note: 'Follow your player. Your player will invite you to link accounts.' },
]

type Stage = 'loading' | 'pick' | 'done'

function messageOf(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return 'Something went wrong. Please try again.'
}

export default function FinishAccountPage() {
  const [stage, setStage] = useState<Stage>('loading')
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [facilityName, setFacilityName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')

  useEffect(() => {
    async function init() {
      const { data } = await supabase.auth.getSession()
      const user = data.session?.user
      if (!user) { window.location.href = '/signin?next=/finish'; return }
      setEmail(user.email ?? '')
      const { data: row } = await supabase.from('users').select('id').eq('id', user.id).maybeSingle()
      if (row) { setStage('done'); return }
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>
      setName(typeof meta.name === 'string' && meta.name ? meta.name : '')
      if (typeof meta.role === 'string') setRole(meta.role)
      setStage('pick')
    }
    init()
  }, [])

  async function save() {
    setError('')
    const cleanName = name.trim()
    if (!cleanName) { setError('Please enter your name.'); return }
    if (!role) { setError('Please choose who you are.'); return }
    if (role === 'facility' && !facilityName.trim()) { setError('Please enter your facility name.'); return }
    setSaving(true)
    try {
      const { data } = await supabase.auth.getSession()
      const user = data.session?.user
      if (!user || !user.email) throw new Error('Please sign in again.')

      const { data: existing } = await supabase.from('users').select('id').eq('id', user.id).maybeSingle()
      if (!existing) {
        const { error: userError } = await supabase.from('users').insert({ id: user.id, email: user.email, name: cleanName, role })
        if (userError) throw userError
      }

      if (role === 'player') {
        const { data: has } = await supabase.from('player_profiles').select('id').eq('user_id', user.id).maybeSingle()
        if (!has) {
          const { error: pe } = await supabase.from('player_profiles').insert({
            user_id: user.id, diq_score: 0, profile_pct: 20, bats: 'R', throws: 'R', positions: [],
            grad_year: new Date().getFullYear() + 2, high_school: '', state: '',
          })
          if (pe) throw pe
        }
      }
      if (role === 'facility') {
        const { data: has } = await supabase.from('facility_profiles').select('id').eq('user_id', user.id).maybeSingle()
        if (!has) {
          const { error: fe } = await supabase.from('facility_profiles').insert({ user_id: user.id, name: facilityName.trim() })
          if (fe) throw fe
        }
      }
      setStage('done')
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setSaving(false)
    }
  }

  const card = { background: '#fff', borderRadius: 14, padding: 32, width: '100%', maxWidth: 440, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' } as const
  const input = { width: '100%', padding: '11px 12px', borderRadius: 8, border: '1px solid #ccc', fontSize: 15, marginBottom: 14, boxSizing: 'border-box' } as const

  return (
    <main style={{ minHeight: '100vh', background: '#f4f3ef', display: 'flex', flexDirection: 'column', fontFamily: '-apple-system, system-ui, Segoe UI, Roboto, sans-serif' }}>
      <header style={{ background: NAVY, padding: '14px 24px' }}>
        <a href="/" style={{ color: '#fff', textDecoration: 'none', fontWeight: 700 }}>Diamond IQ Baseball</a>
      </header>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={card}>
          {stage === 'loading' && <p style={{ color: '#73726c', textAlign: 'center' }}>One moment...</p>}

          {stage === 'pick' && (
            <>
              <h1 style={{ color: NAVY, fontSize: 24, margin: '0 0 6px' }}>Finish your account</h1>
              <p style={{ color: '#73726c', fontSize: 14, margin: '0 0 20px' }}>Your email is confirmed. Tell us who you are and you are ready to go.{email ? ` (${email})` : ''}</p>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#73726c', display: 'block', marginBottom: 6 }}>YOUR NAME</label>
              <input style={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="First and last name" />
              <label style={{ fontSize: 12, fontWeight: 600, color: '#73726c', display: 'block', marginBottom: 8 }}>WHO ARE YOU?</label>
              {ROLES.map((r) => (
                <button key={r.role} onClick={() => setRole(r.role)}
                  style={{ display: 'block', width: '100%', textAlign: 'left', padding: '12px 14px', marginBottom: 8, borderRadius: 10, cursor: 'pointer',
                    border: role === r.role ? `2px solid ${NAVY}` : '1px solid #ccc', background: role === r.role ? '#eef3f9' : '#fff' }}>
                  <div style={{ fontWeight: 600, color: NAVY, fontSize: 15 }}>{r.label}</div>
                  <div style={{ fontSize: 12, color: '#73726c', marginTop: 2 }}>{r.note}</div>
                </button>
              ))}
              {role === 'facility' && (
                <input style={{ ...input, marginTop: 6 }} value={facilityName} onChange={(e) => setFacilityName(e.target.value)} placeholder="Facility name" />
              )}
              {error && <p style={{ color: '#a32d2d', fontSize: 14, margin: '4px 0 12px' }}>{error}</p>}
              <button onClick={save} disabled={saving}
                style={{ width: '100%', background: NAVY, color: '#fff', border: 'none', borderRadius: 8, padding: '13px 0', fontSize: 15, fontWeight: 600, cursor: 'pointer', marginTop: 6 }}>
                {saving ? 'Saving...' : 'Finish'}
              </button>
            </>
          )}

          {stage === 'done' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>&#9989;</div>
              <h1 style={{ color: NAVY, fontSize: 24, margin: '0 0 8px' }}>You are all set</h1>
              <p style={{ color: '#73726c', fontSize: 14, lineHeight: 1.5, margin: '0 0 20px' }}>
                Open the Diamond IQ app and sign in with this email and your password. You can also look around on the web.
              </p>
              <a href="https://apps.apple.com/app/id6765897916" style={{ display: 'block', background: NAVY, color: '#fff', padding: '12px 0', borderRadius: 8, textDecoration: 'none', fontWeight: 600, marginBottom: 10 }}>Get the iPhone app</a>
              <a href="https://play.google.com/store/apps/details?id=com.diqbaseball.app" style={{ display: 'block', background: NAVY, color: '#fff', padding: '12px 0', borderRadius: 8, textDecoration: 'none', fontWeight: 600, marginBottom: 10 }}>Get the Android app</a>
              <a href="/feed" style={{ display: 'block', border: `1px solid ${NAVY}`, color: NAVY, padding: '11px 0', borderRadius: 8, textDecoration: 'none', fontWeight: 600 }}>View the feed on the web</a>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
