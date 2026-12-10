'use client'
import { useState } from 'react'
import { supabase } from '@/lib/supabase'

const NAVY = '#042C53'

// Only allow same-site paths, so a crafted link cannot send someone to another website.
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/feed'
  return raw
}

export default function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSignIn() {
    setError('')
    if (!email.trim() || !password) { setError('Email and password are required'); return }
    setLoading(true)
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }
    // finish-account-v1: signed in but no profile yet -> finish the account first.
    const { data: sess } = await supabase.auth.getSession()
    const uid = sess.session?.user.id
    if (uid) {
      const { data: row } = await supabase.from('users').select('id').eq('id', uid).maybeSingle()
      if (!row) { window.location.href = '/finish'; return }
    }
    const next = safeNext(new URLSearchParams(window.location.search).get('next'))
    window.location.href = next
  }

  const input = { width: '100%', padding: '11px 12px', borderRadius: 8, border: '1px solid #ccc', fontSize: 15, marginBottom: 12, boxSizing: 'border-box' } as const

  return (
    <main style={{ minHeight: '100vh', background: '#f4f3ef', display: 'flex', flexDirection: 'column', fontFamily: '-apple-system, system-ui, Segoe UI, Roboto, sans-serif' }}>
      <header style={{ background: NAVY, padding: '14px 24px' }}>
        <a href="/" style={{ color: '#fff', textDecoration: 'none', fontWeight: 600 }}>Diamond IQ Baseball</a>
      </header>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ background: '#fff', borderRadius: 14, padding: 28, width: '100%', maxWidth: 380, boxShadow: '0 1px 6px rgba(0,0,0,0.08)' }}>
          <h1 style={{ color: NAVY, fontSize: 24, margin: '0 0 6px' }}>Sign in</h1>
          <p style={{ color: '#73726c', fontSize: 14, margin: '0 0 20px' }}>For players, parents, coaches and scouts.</p>
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={input} autoComplete="email" />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={input} autoComplete="current-password"
            onKeyDown={(e) => { if (e.key === 'Enter') handleSignIn() }} />
          {error && <p style={{ color: '#a32d2d', fontSize: 14, margin: '0 0 12px' }}>{error}</p>}
          <button onClick={handleSignIn} disabled={loading}
            style={{ width: '100%', background: NAVY, color: '#fff', border: 'none', borderRadius: 8, padding: '12px 0', fontSize: 15, fontWeight: 600, cursor: 'pointer' }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
          <div style={{ marginTop: 16, fontSize: 14, textAlign: 'center' }}>
            <a href="/forgot-password" style={{ color: NAVY }}>Forgot password?</a>
            <span style={{ color: '#aaa' }}> &middot; </span>
            <a href="/#access" style={{ color: NAVY }}>Get the app</a>
          </div>
        </div>
      </div>
    </main>
  )
}
