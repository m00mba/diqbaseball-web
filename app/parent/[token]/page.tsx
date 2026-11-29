'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import styles from './parent.module.css'
import Header from '@/app/components/Header'

import { use } from 'react'

export default function ParentView({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [player, setPlayer] = useState<any>(null)
  const [sessions, setSessions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  // Log game state
  const [showLogGame, setShowLogGame] = useState(false)
  const [gameDate, setGameDate] = useState(new Date().toISOString().slice(0, 10))
  const [opponent, setOpponent] = useState('')
  const [ab, setAb] = useState('')
  const [h, setH] = useState('')
  const [hr, setHr] = useState('')
  const [rbi, setRbi] = useState('')
  const [bb, setBb] = useState('')
  const [so, setSo] = useState('')
  const [runs, setRuns] = useState('')
  const [doubles, setDoubles] = useState('')
  const [triples, setTriples] = useState('')
  const [hbp, setHbp] = useState('')
  const [sb, setSb] = useState('')
  const [result, setResult] = useState('W')
  const [seasonType, setSeasonType] = useState('travel')
  const [gameStats, setGameStats] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  // Parent account state
  const [parentUser, setParentUser] = useState<any>(null)
  const [showSignup, setShowSignup] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [parentEmail, setParentEmail] = useState('')
  const [parentPassword, setParentPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('') // parent-set-password-v1
  const [parentName, setParentName] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')

  // Someone arriving via the invite-email link already has a real Supabase
  // Auth session (created when they clicked the emailed link) — but no
  // public.users row yet, since the invite flow only creates the auth
  // account. Previously this looked identical to "not signed in at all",
  // sending them into the normal signup form, which then failed because
  // that email was already registered. This tracks that specific state
  // so we can complete their profile with just a name instead.
  const [needsProfileCompletion, setNeedsProfileCompletion] = useState(false)
  const [pendingAuthUser, setPendingAuthUser] = useState<any>(null)
  const [completingProfile, setCompletingProfile] = useState(false)
  // 'pending' = waiting for the player to approve; 'approved' = already linked
  const [linkStatus, setLinkStatus] = useState('')

  useEffect(() => {
    loadProfile()
    checkParentSession()
  }, [token])

  async function checkParentSession() {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data } = await supabase.from('users').select('*').eq('id', user.id).maybeSingle()
      if (data?.role === 'parent') {
        setParentUser(data)
      } else if (!data) {
        // Real auth session (almost certainly just arrived via the invite
        // email link), but no public.users row yet — let them complete
        // their profile with just a name, instead of sending them into
        // the signup form where auth.signUp() would fail on this
        // already-registered email.
        setNeedsProfileCompletion(true)
        setPendingAuthUser(user)
        if (user.user_metadata?.name) setParentName(String(user.user_metadata.name))
      }
    }
  }

  // Asks the database to link this signed-in parent to the player. The link starts as
  // 'pending' until the player approves it in the app.
  async function linkToPlayer(): Promise<string> {
    const { data, error } = await supabase.rpc('link_parent_via_token', { p_token: token })
    if (error) throw error
    return (data as string) ?? 'pending'
  }

  async function handleCompleteProfile() {
    if (!parentName.trim()) {
      setAuthError('Please enter your name')
      return
    }
    // parent-set-password-v1: an invited parent has no password yet. Without
    // one they could never sign in again after this visit.
    if (parentPassword.length < 8) {
      setAuthError('Please choose a password of at least 8 characters')
      return
    }
    if (parentPassword !== confirmPassword) {
      setAuthError('The two passwords do not match')
      return
    }
    if (!pendingAuthUser) return
    setCompletingProfile(true)
    setAuthError('')
    try {
      const { error: pwError } = await supabase.auth.updateUser({ password: parentPassword })
      // A retry after a later step failed re-sends the same password; that is fine.
      if (pwError && !/different from the old|same_password/i.test(String((pwError as any).code ?? '') + ' ' + pwError.message)) {
        throw pwError
      }
      const { error: userError } = await supabase.from('users').insert({
        id: pendingAuthUser.id,
        email: pendingAuthUser.email,
        name: parentName.trim(),
        role: 'parent',
      })
      if (userError) throw userError

      const status = await linkToPlayer()
      setLinkStatus(status)

      setParentUser({ id: pendingAuthUser.id, name: parentName.trim(), email: pendingAuthUser.email, role: 'parent' })
      setNeedsProfileCompletion(false)
      setPendingAuthUser(null)
      setSuccessMsg('download_app')
    } catch (e: any) {
      setAuthError(e.message)
    } finally {
      setCompletingProfile(false)
    }
  }

  async function handleParentSignup() {
    if (!parentEmail || !parentPassword || !parentName) {
      setAuthError('Please fill in all fields')
      return
    }
    setAuthLoading(true)
    setAuthError('')
    try {
      // Create auth account
      const { data: authData, error: signupError } = await supabase.auth.signUp({
        email: parentEmail,
        password: parentPassword,
        options: {
          data: { name: parentName.trim(), role: 'parent' },
          emailRedirectTo: 'https://iqbio.io/auth/callback',
        },
      })
      if (signupError) throw signupError

      if (authData.session && authData.user) {
        // Email confirmation is off: already signed in, so finish right away
        const { error: userError } = await supabase.from('users').insert({
          id: authData.user.id,
          email: parentEmail,
          name: parentName.trim(),
          role: 'parent',
        })
        if (userError) throw userError

        const status = await linkToPlayer()
        setLinkStatus(status)
        setParentUser({ id: authData.user.id, name: parentName.trim(), email: parentEmail, role: 'parent' })
        setShowSignup(false)
        setSuccessMsg('download_app')
      } else {
        // Email confirmation is on (the normal case): no session until they confirm
        setShowSignup(false)
        setShowLogin(true)
        setSuccessMsg('Check your email (and your spam folder) to confirm your account. Then come back to this page and sign in to finish linking to ' + (player?.user?.name?.split(' ')[0] ?? 'your player') + '.')
      }
    } catch (e: any) {
      setAuthError(e.message)
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleParentLogin() {
    if (!parentEmail || !parentPassword) {
      setAuthError('Please enter email and password')
      return
    }
    setAuthLoading(true)
    setAuthError('')
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parentEmail,
        password: parentPassword,
      })
      if (error) throw error

      // Make sure a profile row exists (it is created at the first sign-in after email confirmation)
      let userData: any = (await supabase.from('users').select('*').eq('id', data.user.id).maybeSingle()).data
      let createdNow = false
      if (!userData) {
        const metaName = String(data.user.user_metadata?.name ?? '').trim()
        const { error: createError } = await supabase.from('users').insert({
          id: data.user.id,
          email: data.user.email,
          name: metaName || (data.user.email ?? 'Parent'),
          role: 'parent',
        })
        if (createError) throw createError
        userData = (await supabase.from('users').select('*').eq('id', data.user.id).maybeSingle()).data
        createdNow = true
      }

      // Link to the player (starts as pending until the player approves it)
      if (userData?.role === 'parent' && player) {
        const status = await linkToPlayer()
        setLinkStatus(status)
        if (createdNow) {
          setSuccessMsg('download_app')
        } else if (status === 'pending') {
          setSuccessMsg('Your request to link to ' + (player?.user?.name?.split(' ')[0] ?? 'your player') + ' is waiting for their approval in the app.')
        }
      }

      setParentUser(userData)
      setShowLogin(false)
    } catch (e: any) {
      setAuthError(e.message)
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleParentSignOut() {
    await supabase.auth.signOut()
    setParentUser(null)
  }

  async function loadProfile() {
    setLoading(true)

    // Looked up through a database function, so visitors can never read the
    // parent-token column directly.
    const { data: profile, error } = await supabase
      .rpc('get_player_by_parent_token', { p_token: token })

    if (error || !profile) {
      setNotFound(true)
      setLoading(false)
      return
    }

    setPlayer(profile)

    // Load verified sessions
    const { data: sessionData } = await supabase
      .from('verified_measurables')
      .select('*, facility:facility_profiles(name)')
      .eq('player_id', profile.id)
      .order('verified_at', { ascending: false })
    setSessions(sessionData ?? [])

    // Load recent game stats
    const { data: statsData } = await supabase
      .from('game_stats')
      .select('*')
      .eq('player_id', profile.id)
      .order('game_date', { ascending: false })
      .limit(10)
    setGameStats(statsData ?? [])

    setLoading(false)
  }

  async function handleLogGame() {
    if (!parentUser) {
      setSuccessMsg('Please sign in or create an account to log games.')
      return
    }
    if (!opponent.trim() || !ab) {
      setSuccessMsg('Please fill in opponent and at bats')
      return
    }
    setSaving(true)
    try {
      const { error } = await supabase
        .from('game_stats')
        .insert({
          player_id: player.id,
          logged_by: parentUser.id,
          opponent: opponent.trim(),
          game_date: gameDate,
          result,
          level: seasonType === 'hs_varsity' ? 'hs_varsity' : 'travel',
          season_type: seasonType,
          season_year: new Date().getFullYear(),
          ab: parseInt(ab) || 0,
          h: parseInt(h) || 0,
          hr: parseInt(hr) || 0,
          rbi: parseInt(rbi) || 0,
          bb: parseInt(bb) || 0,
          k: parseInt(so) || 0,
          runs: parseInt(runs) || 0,
          doubles: parseInt(doubles) || 0,
          triples: parseInt(triples) || 0,
          hbp: parseInt(hbp) || 0,
          sb: parseInt(sb) || 0,
          source: 'player',
        })
      if (error) throw error
      setSuccessMsg('✅ Game logged successfully!')
      setShowLogGame(false)
      setOpponent(''); setAb(''); setH(''); setHr(''); setRbi(''); setBb(''); setSo('')
      setRuns(''); setDoubles(''); setTriples(''); setHbp(''); setSb('')
      // Reload stats
      const { data } = await supabase.from('game_stats').select('*')
        .eq('player_id', player.id).order('game_date', { ascending: false }).limit(10)
      setGameStats(data ?? [])
      setTimeout(() => setSuccessMsg(''), 3000)
    } catch (e: any) {
      setSuccessMsg(`Error: ${e?.message ?? 'Please try again.'}`)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteGame(gameId: string) {
    if (!confirm('Delete this game? This cannot be undone.')) return
    const { error } = await supabase
      .from('game_stats')
      .delete()
      .eq('id', gameId)
    if (error) {
      alert(`Could not delete: ${error.message}`)
      return
    }
    setGameStats(prev => prev.filter(g => g.id !== gameId))
  }

  if (loading) return (
    <div className={styles.loadingPage}>
      <div className={styles.loadingDot} />
    </div>
  )

  if (notFound) return (
    <div className={styles.notFound}>
      <div className={styles.notFoundIcon}>⚾</div>
      <h2>Link not found</h2>
      <p>This parent link may have expired or is incorrect.</p>
    </div>
  )

  const latestSession = sessions[0]

  return (
    <div className={styles.page}>
      <Header />

      <div className={styles.container}>
        {successMsg === 'download_app' && (
          <div style={{ backgroundColor: '#042C53', borderRadius: 12, padding: 20, marginBottom: 20, textAlign: 'center' }}>
            <div style={{ fontSize: 22, marginBottom: 8 }}>🎉</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 6 }}>{linkStatus === 'approved' ? 'You are linked!' : 'Account Created!'}</div>
            <div style={{ fontSize: 13, color: 'rgba(181,212,244,0.9)', marginBottom: 16, lineHeight: 1.5 }}>
              {linkStatus === 'approved' ? '' : 'Your request to link to ' + (player?.user?.name ?? 'your player') + ' was sent. They need to approve it in the app (under Alerts). '}Download the Diamond IQ Baseball app to manage {player?.user?.name ?? 'your player'}'s profile, log games, and help promote their recruiting profile.
            </div>
            <a href="https://apps.apple.com/app/diamond-iq-baseball/id6765897916" 
               style={{ display: 'inline-block', backgroundColor: '#C9A227', color: '#042C53', 
                        fontWeight: 700, fontSize: 14, padding: '12px 24px', borderRadius: 8, 
                        textDecoration: 'none' }}>
              📱 Download on the App Store
            </a>
            <div style={{ fontSize: 11, color: 'rgba(181,212,244,0.6)', marginTop: 10 }}>Free · Available on iPhone and iPad</div>
          </div>
        )}
        {successMsg && successMsg !== 'download_app' && <div className={styles.successBar}>{successMsg}</div>}

        {/* App download reminder for logged-in parents */}
        {parentUser && successMsg !== 'download_app' && (
          <div style={{ backgroundColor: '#E6F1FB', borderRadius: 10, padding: 14, marginBottom: 16, 
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ fontSize: 13, color: '#042C53', fontWeight: 500 }}>
              📱 Manage {player?.user?.name?.split(' ')[0] ?? 'their'}'s profile on the go
            </div>
            <a href="https://apps.apple.com/app/diamond-iq-baseball/id6765897916"
               style={{ backgroundColor: '#042C53', color: '#C9A227', fontWeight: 700, fontSize: 12,
                        padding: '8px 14px', borderRadius: 6, textDecoration: 'none', whiteSpace: 'nowrap' }}>
              Get App
            </a>
          </div>
        )}

        {/* Player hero */}
        <div className={styles.hero}>
          <div className={styles.avatar}>
            {player.photo_url
              ? <img src={player.photo_url} alt={player.user?.name} className={styles.avatarImg} />
              : <span className={styles.avatarInitial}>{(player.user?.name ?? '?').charAt(0)}</span>
            }
          </div>
          <div>
            <h1 className={styles.playerName}>{player.user?.name}</h1>
            <div className={styles.playerMeta}>
              {(player.positions ?? []).length > 0 && (
                <span className={styles.metaTag}>{player.positions.join(' / ')}</span>
              )}
              {player.grad_year && <span className={styles.metaTag}>Class of {player.grad_year}</span>}
            </div>
            <div className={styles.diqScore}>
              <span className={styles.diqValue}>{(player.diq_score ?? 0).toFixed(1)}</span>
              <span className={styles.diqLabel}> DIQ Score</span>
            </div>
          </div>
        </div>

        {/* Parent Account Section */}
        {needsProfileCompletion ? (
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>👋 Welcome!</h3>
            <p style={{ fontSize: 13, color: '#73726c', marginBottom: 16 }}>
              You're verified — add your name and choose a password to finish linking to {player.user?.name?.split(' ')[0]}'s profile. You will use this password to sign in next time.
            </p>
            {authError && <div style={{ color: '#CC2E2E', fontSize: 13, marginBottom: 8 }}>{authError}</div>}
            <input className={styles.input} value={parentName} onChange={e => setParentName(e.target.value)}
              placeholder="Your full name" style={{ marginBottom: 12 }} />
            <input className={styles.input} type="password" value={parentPassword} onChange={e => setParentPassword(e.target.value)}
              placeholder="Create a password (8+ characters)" autoComplete="new-password" style={{ marginBottom: 12 }} />
            <input className={styles.input} type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Type the password again" autoComplete="new-password" style={{ marginBottom: 12 }} />
            <button className={styles.saveBtn} onClick={handleCompleteProfile} disabled={completingProfile}>
              {completingProfile ? 'Saving...' : 'Continue'}
            </button>
          </div>
        ) : !parentUser ? (
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>📱 Parent Account</h3>
            <p style={{ fontSize: 13, color: '#73726c', marginBottom: 16 }}>
              Create an account to manage {player.user?.name?.split(' ')[0]}&apos;s profile, post highlights, and receive notifications.
            </p>
            {showSignup ? (
              <div>
                {authError && <div style={{ color: '#CC2E2E', fontSize: 13, marginBottom: 8 }}>{authError}</div>}
                <input className={styles.input} value={parentName} onChange={e => setParentName(e.target.value)}
                  placeholder="Your full name" style={{ marginBottom: 8 }} />
                <input className={styles.input} type="email" value={parentEmail} onChange={e => setParentEmail(e.target.value)}
                  placeholder="Your email" style={{ marginBottom: 8 }} />
                <input className={styles.input} type="password" value={parentPassword} onChange={e => setParentPassword(e.target.value)}
                  placeholder="Create password" style={{ marginBottom: 12 }} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className={styles.saveBtn} onClick={handleParentSignup} disabled={authLoading}>
                    {authLoading ? 'Creating...' : 'Create Account'}
                  </button>
                  <button className={styles.logGameBtn} onClick={() => { setShowSignup(false); setAuthError('') }}>Cancel</button>
                </div>
                <p style={{ fontSize: 12, color: '#73726c', marginTop: 12 }}>
                  Already have an account? <span style={{ color: '#185FA5', cursor: 'pointer' }} onClick={() => { setShowSignup(false); setShowLogin(true) }}>Sign in</span>
                </p>
              </div>
            ) : showLogin ? (
              <div>
                {authError && <div style={{ color: '#CC2E2E', fontSize: 13, marginBottom: 8 }}>{authError}</div>}
                <input className={styles.input} type="email" value={parentEmail} onChange={e => setParentEmail(e.target.value)}
                  placeholder="Your email" style={{ marginBottom: 8 }} />
                <input className={styles.input} type="password" value={parentPassword} onChange={e => setParentPassword(e.target.value)}
                  placeholder="Password" style={{ marginBottom: 12 }} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className={styles.saveBtn} onClick={handleParentLogin} disabled={authLoading}>
                    {authLoading ? 'Signing in...' : 'Sign In'}
                  </button>
                  <button className={styles.logGameBtn} onClick={() => { setShowLogin(false); setAuthError('') }}>Cancel</button>
                </div>
                <p style={{ fontSize: 12, color: '#73726c', marginTop: 12 }}>
                  No account? <span style={{ color: '#185FA5', cursor: 'pointer' }} onClick={() => { setShowLogin(false); setShowSignup(true) }}>Create one</span>
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button className={styles.saveBtn} onClick={() => setShowSignup(true)}>Create Parent Account</button>
                <button className={styles.logGameBtn} onClick={() => setShowLogin(true)}>Sign In</button>
              </div>
            )}
          </div>
        ) : (
          <div className={styles.card} style={{ background: '#042C53' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>👋 {parentUser.name}</div>
                <div style={{ fontSize: 12, color: '#9BC4E2', marginTop: 2 }}>Linked to {player.user?.name}</div>
              </div>
              <button onClick={handleParentSignOut}
                style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 8, padding: '6px 12px', color: '#9BC4E2', fontSize: 12, cursor: 'pointer' }}>
                Sign Out
              </button>
            </div>
          </div>
        )}

        {/* Latest verified session */}
        {latestSession && (
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>Latest Verified Session</h3>
            <p className={styles.sessionMeta}>
              {latestSession.facility?.name} · {new Date(latestSession.verified_at).toLocaleDateString()}
            </p>
            <div className={styles.metricsGrid}>
              {latestSession.exit_velo && <div className={styles.metric}><span className={styles.metricVal}>{latestSession.exit_velo} mph</span><span className={styles.metricLbl}>Max Exit Velo</span></div>}
              {latestSession.avg_exit_velo && <div className={styles.metric}><span className={styles.metricVal}>{latestSession.avg_exit_velo} mph</span><span className={styles.metricLbl}>Avg Exit Velo</span></div>}
              {latestSession.bat_speed && <div className={styles.metric}><span className={styles.metricVal}>{latestSession.bat_speed} mph</span><span className={styles.metricLbl}>Bat Speed</span></div>}
              {latestSession.launch_angle && <div className={styles.metric}><span className={styles.metricVal}>{latestSession.launch_angle}°</span><span className={styles.metricLbl}>Launch Angle</span></div>}
              {latestSession.fb_velo && <div className={styles.metric}><span className={styles.metricVal}>{latestSession.fb_velo} mph</span><span className={styles.metricLbl}>FB Velo</span></div>}
              {latestSession.arm_velo && <div className={styles.metric}><span className={styles.metricVal}>{latestSession.arm_velo} mph</span><span className={styles.metricLbl}>Arm Velo</span></div>}
            </div>

            {latestSession.ai_report && (
              <div className={styles.aiBox}>
                <div className={styles.aiTitle}>🏟 Facility Analysis</div>
                <p className={styles.aiText}>
                  {latestSession.ai_report
                    .replace(/^#{1,3}\s*(STRENGTHS|OPPORTUNITIES|RECOMMENDED DRILLS)[:\s]*/gim, '')
                    .replace(/\*\*/g, '')
                    .trim()
                    .substring(0, 300)}
                  {latestSession.ai_report.length > 300 ? '...' : ''}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Session history */}
        {sessions.length > 1 && (
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>Session History ({sessions.length})</h3>
            {sessions.map(s => (
              <div key={s.id} className={styles.sessionRow}>
                <div>
                  <div className={styles.sessionFacility}>{s.facility?.name}</div>
                  <div className={styles.sessionDate}>{new Date(s.verified_at).toLocaleDateString()}</div>
                </div>
                <div className={styles.sessionMetrics}>
                  {s.exit_velo && <span className={styles.sessionBadge}>EV {s.exit_velo}</span>}
                  {s.bat_speed && <span className={styles.sessionBadge}>BS {s.bat_speed}</span>}
                  {s.fb_velo && <span className={styles.sessionBadge}>FB {s.fb_velo}</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Log game section */}
        <div className={styles.card}>
          <div className={styles.logGameHeader}>
            <div>
              <h3 className={styles.cardTitle}>Log a Game</h3>
              <p className={styles.logGameSubtitle}>Help {player.user?.name?.split(' ')[0]} track their stats</p>
            </div>
            <button
              className={styles.logGameBtn}
              onClick={() => setShowLogGame(!showLogGame)}
            >
              {showLogGame ? 'Cancel' : '+ Log Game'}
            </button>
          </div>

          {showLogGame && (
            <div className={styles.logForm}>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Date</label>
                  <input className={styles.input} type="date" value={gameDate} onChange={e => setGameDate(e.target.value)} />
                </div>
                <div className={styles.formGroup} style={{ flex: 2 }}>
                  <label className={styles.label}>Opponent</label>
                  <input className={styles.input} value={opponent} onChange={e => setOpponent(e.target.value)} placeholder="Team name" />
                </div>
              </div>

              {/* Result and Season Type */}
              <div className={styles.formRow} style={{ marginBottom: 12 }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Result</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {['W', 'L', 'T'].map(r => (
                      <button key={r} onClick={() => setResult(r)}
                        style={{ padding: '8px 16px', borderRadius: 8, border: '1.5px solid',
                          borderColor: result === r ? '#042C53' : '#ddd',
                          background: result === r ? '#042C53' : '#fff',
                          color: result === r ? '#fff' : '#73726c',
                          fontWeight: result === r ? 700 : 400, cursor: 'pointer' }}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Season Type</label>
                  <select className={styles.input} value={seasonType} onChange={e => setSeasonType(e.target.value)}>
                    <option value="travel">Travel</option>
                    <option value="hs_varsity">HS Varsity</option>
                    <option value="hs_jv">HS JV</option>
                    <option value="showcase">Showcase</option>
                  </select>
                </div>
              </div>

              <div className={styles.statsGrid}>
                {[
                  { label: 'AB', value: ab, setter: setAb },
                  { label: 'H', value: h, setter: setH },
                  { label: '2B', value: doubles, setter: setDoubles },
                  { label: '3B', value: triples, setter: setTriples },
                  { label: 'HR', value: hr, setter: setHr },
                  { label: 'RBI', value: rbi, setter: setRbi },
                  { label: 'R', value: runs, setter: setRuns },
                  { label: 'BB', value: bb, setter: setBb },
                  { label: 'K', value: so, setter: setSo },
                  { label: 'HBP', value: hbp, setter: setHbp },
                  { label: 'SB', value: sb, setter: setSb },
                ].map(({ label, value, setter }) => (
                  <div key={label} className={styles.statInput}>
                    <label className={styles.statLabel}>{label}</label>
                    <input
                      className={styles.statField}
                      type="number"
                      min="0"
                      value={value}
                      onChange={e => setter(e.target.value)}
                      placeholder="0"
                    />
                  </div>
                ))}
              </div>

              <button
                className={styles.saveBtn}
                onClick={handleLogGame}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Game'}
              </button>
            </div>
          )}
        </div>

        {/* Recent Game Stats */}
        {gameStats.length > 0 && (
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>Recent Games ({gameStats.length})</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8f8f7' }}>
                    {['Date', 'Opponent', 'AB', 'H', 'HR', 'RBI', 'BB', 'K', 'SB', 'Src', ...(parentUser ? [''] : [])].map((h, i) => (
                      <th key={i} style={{ padding: '6px 8px', textAlign: 'left', fontSize: 10, fontWeight: 600, color: '#73726c', textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {gameStats.map(g => (
                    <tr key={g.id} style={{ borderTop: '1px solid #f0f0f0' }}>
                      <td style={{ padding: '6px 8px', color: '#73726c', whiteSpace: 'nowrap' }}>{new Date(g.game_date + 'T12:00:00').toLocaleDateString()}</td>
                      <td style={{ padding: '6px 8px', fontWeight: 500, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.opponent}</td>
                      <td style={{ padding: '6px 8px', color: '#73726c' }}>{g.ab}</td>
                      <td style={{ padding: '6px 8px', color: '#73726c' }}>{g.h}</td>
                      <td style={{ padding: '6px 8px', color: '#73726c' }}>{g.hr}</td>
                      <td style={{ padding: '6px 8px', color: '#73726c' }}>{g.rbi}</td>
                      <td style={{ padding: '6px 8px', color: '#73726c' }}>{g.bb}</td>
                      <td style={{ padding: '6px 8px', color: '#73726c' }}>{g.k}</td>
                      <td style={{ padding: '6px 8px', color: '#73726c' }}>{g.sb}</td>
                      <td style={{ padding: '6px 8px' }}>
                        <span style={{ fontSize: 9, fontWeight: 600, padding: '2px 5px', borderRadius: 4,
                          background: g.source === 'gamechanger' ? '#E6F1FB' : '#f0f0f0',
                          color: g.source === 'gamechanger' ? '#185FA5' : '#73726c' }}>
                          {g.source === 'gamechanger' ? 'Coach' : 'Self'}
                        </span>
                      </td>
                      {parentUser && (
                        <td style={{ padding: '6px 8px' }}>
                          {g.logged_by === parentUser.id && (
                            <button
                              onClick={() => handleDeleteGame(g.id)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#CC2E2E', fontSize: 13, padding: '2px 4px' }}
                              title="Delete this game"
                            >✕</button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className={styles.footer}>
          <p className={styles.footerText}>Diamond IQ — Verified Athlete Intelligence</p>
        </div>
      </div>
    </div>
  )
}
