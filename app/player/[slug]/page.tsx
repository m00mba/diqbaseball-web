'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import styles from './player.module.css'

const METRIC_LABELS: Record<string, string> = {
  exit_velo: 'Max Exit Velo', avg_exit_velo: 'Avg Exit Velo',
  launch_angle: 'Launch Angle', hard_hit_avg: 'Hard Hit %',
  bat_speed: 'Bat Speed', distance: 'Avg Distance',
  max_distance: 'Max Distance', arm_velo: 'Arm Velo',
  sixty_time: '60 Time', fb_velo: 'FB Velo',
  hittrax_avg: 'Sim AVG', hittrax_slg: 'Sim SLG',
}

const METRIC_UNITS: Record<string, string> = {
  exit_velo: 'mph', avg_exit_velo: 'mph', launch_angle: '°',
  hard_hit_avg: '%', bat_speed: 'mph', distance: 'ft',
  max_distance: 'ft', arm_velo: 'mph', sixty_time: 's',
  fb_velo: 'mph', hittrax_avg: '', hittrax_slg: '',
}

import { use } from 'react'

export default function PlayerPublicProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const [player, setPlayer] = useState<any>(null)
  const [sessions, setSessions] = useState<any[]>([])
  const [gameStats, setGameStats] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [copied, setCopied] = useState(false)
  const [followerCount, setFollowerCount] = useState(0)
  const [profileVideo, setProfileVideo] = useState<any>(null)

  useEffect(() => {
    loadProfile()
  }, [slug])

  async function loadProfile() {
    setLoading(true)

    // Find player by slug
    const { data: profile, error } = await supabase
      .from('player_profiles')
      .select(`
        id, user_id, public_slug, positions, grad_year, high_school, travel_team, state,
        height_in, weight_lbs, bats, throws, bio, diq_score, photo_url,
        hittrax_visible,
        user:users(name)
      `)
      .eq('public_slug', slug)
      .single()

    if (error || !profile) {
      setNotFound(true)
      setLoading(false)
      return
    }

    // web-player-academics-v1: academics live in their own table; the database
    // only returns them when this visitor is allowed to see them.
    const { data: acad } = await supabase
      .from('player_academics')
      .select('gpa, sat, act')
      .eq('player_id', profile.id)
      .maybeSingle()
    setPlayer({ ...profile, gpa: acad?.gpa ?? null, sat: acad?.sat ?? null, act: acad?.act ?? null })

    // Load follower count (coaches and scouts following this player)
    const { count } = await supabase
      .from('follows')
      .select('id', { count: 'exact', head: true })
      .eq('following_id', profile.user_id)
    setFollowerCount(count ?? 0)

    // Load game stats
    const { data: stats } = await supabase
      .from('game_stats')
      .select('*')
      .eq('player_id', profile.id)
      .order('game_date', { ascending: false })
    setGameStats(stats ?? [])

    // Load the player's chosen profile video. The public page shows only this one.
    // Only the columns needed to play it are requested.
    const { data: videoRows } = await supabase
      .from('player_videos')
      .select('id, title, playback_url')
      .eq('player_id', profile.id)
      .eq('is_profile_video', true)
      .order('sort_order', { ascending: true })
      .limit(1)
    setProfileVideo(videoRows?.[0] ?? null)

    // Load verified sessions if hittrax_visible
    if (profile.hittrax_visible !== false) {
      const { data: sessionData } = await supabase
        .from('verified_measurables')
        .select('*, facility:facility_profiles(name)')
        .eq('player_id', profile.id)
        .order('verified_at', { ascending: false })
        .limit(5)
      setSessions(sessionData ?? [])
    }

    setLoading(false)
  }

  function copyLink() {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return (
    <div className={styles.loadingPage}>
      <div className={styles.loadingDot} />
    </div>
  )

  if (notFound) return (
    <div className={styles.notFound}>
      <div className={styles.notFoundIcon}>⚾</div>
      <h2>Player not found</h2>
      <p>This profile may have been removed or the link is incorrect.</p>
    </div>
  )

  const latestSession = sessions[0]
  const positions = player.positions ?? []
  const isHitter = positions.some((p: string) => !['RHP', 'LHP'].includes(p))
  const isPitcher = positions.some((p: string) => ['RHP', 'LHP'].includes(p))

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerLogo}>
          <a href="https://iqbio.io" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 6 }}><span className={styles.logoText}>Diamond IQ</span><span style={{ color: "#C9A227", fontSize: 9, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", border: "1px solid #C9A227", padding: "1px 5px", borderRadius: 3 }}>Baseball</span></a>
          <span className={styles.logoTagline}>Verified Athlete Intelligence</span>
        </div>
        <button className={styles.shareBtn} onClick={copyLink}>
          {copied ? '✓ Copied!' : '🔗 Share Profile'}
        </button>
      </header>

      <div className={styles.container}>
        {/* Hero */}
        <div className={styles.hero}>
          <div className={styles.heroLeft}>
            <div className={styles.avatar}>
              {player.photo_url
                ? <img src={player.photo_url} alt={player.user?.name} className={styles.avatarImg} />
                : <span className={styles.avatarInitial}>{(player.user?.name ?? '?').charAt(0)}</span>
              }
            </div>
            <div>
              <h1 className={styles.playerName}>{player.user?.name ?? 'Player'}</h1>
              <div className={styles.playerMeta}>
                {positions.length > 0 && <span className={styles.metaTag}>{positions.join(' / ')}</span>}
                {player.grad_year && <span className={styles.metaTag}>Class of {player.grad_year}</span>}
                {player.bats && player.throws && <span className={styles.metaTag}>B/T: {player.bats}/{player.throws}</span>}
                {player.height_in && <span className={styles.metaTag}>{Math.floor(player.height_in / 12)}'{player.height_in % 12}"</span>}
                {player.weight_lbs && <span className={styles.metaTag}>{player.weight_lbs} lbs</span>}
              </div>
              <div className={styles.schoolInfo}>
                {player.high_school && <span>🏫 {player.high_school}</span>}
                {player.travel_team && <span>⚾ {player.travel_team}</span>}
                {player.state && <span>📍 {player.state}</span>}
              </div>
            </div>
          </div>
          <div className={styles.heroRight}>
            <div className={styles.diqScore}>
              <div className={styles.diqScoreValue}>{(player.diq_score ?? 0).toFixed(1)}</div>
              <div className={styles.diqScoreLabel}>DIQ Score</div>
              {followerCount > 0 && (
                <div style={{ marginTop: 8, fontSize: 11, color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>
                  👁 {followerCount} {followerCount === 1 ? 'follower' : 'followers'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bio */}
        {player.bio && (
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>About</h3>
            <p className={styles.bio}>{player.bio}</p>
          </div>
        )}

        {/* Academic */}
        {(player.gpa || player.sat || player.act) && (
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>Academics</h3>
            <div className={styles.academicRow}>
              {player.gpa && <div className={styles.acadStat}><span className={styles.acadValue}>{player.gpa}</span><span className={styles.acadLabel}>GPA</span></div>}
              {player.sat && <div className={styles.acadStat}><span className={styles.acadValue}>{player.sat}</span><span className={styles.acadLabel}>SAT</span></div>}
              {player.act && <div className={styles.acadStat}><span className={styles.acadValue}>{player.act}</span><span className={styles.acadLabel}>ACT</span></div>}
            </div>
          </div>
        )}

        {/* Verified Metrics */}
        {player.hittrax_visible !== false && sessions.length > 0 && (
          <div className={styles.card}>
            <div className={styles.cardTitleRow}>
              <h3 className={styles.cardTitle}>✅ Verified Metrics</h3>
              <span className={styles.verifiedBadge}>
                Verified by {latestSession?.facility?.name ?? 'Facility'}
              </span>
            </div>
            <p className={styles.verifiedDate}>
              Latest session: {new Date(latestSession.verified_at).toLocaleDateString()}
            </p>
            <div className={styles.metricsGrid}>
              {Object.entries(METRIC_LABELS)
                .filter(([key]) => latestSession[key] != null)
                .filter(([key]) => {
                  if (isHitter && !isPitcher) return !['fb_velo', 'fb_spin_rate'].includes(key)
                  if (isPitcher && !isHitter) return !['exit_velo', 'avg_exit_velo', 'bat_speed', 'hard_hit_avg', 'hittrax_avg', 'hittrax_slg'].includes(key)
                  return true
                })
                .map(([key, label]) => (
                  <div key={key} className={styles.metricCard}>
                    <div className={styles.metricValue}>{latestSession[key]}{METRIC_UNITS[key]}</div>
                    <div className={styles.metricLabel}>{label}</div>
                  </div>
                ))}
            </div>

            {/* AI Analysis from latest session. The public page shows strengths only;
                development areas and drills are intentionally not displayed here. */}
            {player.hittrax_visible !== false && latestSession.ai_report && (() => {
              const normalized = latestSession.ai_report
                .replace(/^#{1,3}\s*STRENGTHS\s*/im, 'STRENGTHS:')
                .replace(/^#{1,3}\s*OPPORTUNITIES\s*/im, 'OPPORTUNITIES:')
                .replace(/^#{1,3}\s*RECOMMENDED DRILLS\s*/im, 'RECOMMENDED DRILLS:')
                .replace(/^#[^#\n]*\n/m, '')

              const strengthsMatch = normalized.match(/STRENGTHS:([\s\S]*?)(?=OPPORTUNITIES:|RECOMMENDED DRILLS:|$)/i)
              const strengthsText = strengthsMatch ? strengthsMatch[1].replace(/\*\*/g, '').trim() : ''

              // No recognizable Strengths section means show nothing. The raw text
              // could contain development notes and there is no safe way to tell.
              if (!strengthsText) return null

              return (
                <div className={styles.aiReport}>
                  <div className={styles.aiSectionTitle} style={{ color: '#042C53' }}>🏟 Facility Analysis</div>
                  <div className={styles.aiSection}>
                    <div className={styles.aiSectionLabel} style={{ color: '#27500A' }}>✅ Strengths</div>
                    <p className={styles.aiText}>{strengthsText}</p>
                  </div>
                </div>
              )
            })()}

            {/* Session history */}
            {sessions.length > 1 && (
              <div className={styles.sessionHistory}>
                <div className={styles.sessionHistoryTitle}>Session History</div>
                {sessions.map((s, i) => (
                  <div key={s.id} className={styles.sessionRow}>
                    <span className={styles.sessionDate}>{new Date(s.verified_at).toLocaleDateString()}</span>
                    <span className={styles.sessionFacility}>{s.facility?.name ?? '—'}</span>
                    {s.exit_velo && <span className={styles.sessionMetric}>EV {s.exit_velo} mph</span>}
                    {s.bat_speed && <span className={styles.sessionMetric}>BS {s.bat_speed} mph</span>}
                    {s.fb_velo && <span className={styles.sessionMetric}>FB {s.fb_velo} mph</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Profile highlight video: shown only when the player has chosen one */}
        {profileVideo?.playback_url && (
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>🎥 Highlight Video</h3>
            <video
              controls
              preload="metadata"
              playsInline
              src={profileVideo.playback_url}
              style={{ width: '100%', maxHeight: 480, borderRadius: 10, background: '#000' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: 13, color: '#73726c' }}>
              <span>{profileVideo.title}</span>
              <a href={profileVideo.playback_url} target="_blank" rel="noopener noreferrer" style={{ color: '#185FA5', textDecoration: 'none' }}>
                Open in a new tab
              </a>
            </div>
          </div>
        )}

        {/* Game Stats by Season */}
        {gameStats.length > 0 && (() => {
          // Group by season_year + season_type
          const seasons: Record<string, any[]> = {}
          gameStats.forEach(g => {
            const year = g.season_year ?? new Date(g.game_date).getFullYear()
            const type = g.season_type ?? 'Season'
            const key = `${year} ${type}`
            if (!seasons[key]) seasons[key] = []
            seasons[key].push(g)
          })

          return (
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Game Statistics</h3>
              {Object.entries(seasons).map(([seasonKey, games]) => {
                const totals = games.reduce((acc, g) => ({
                  ab: acc.ab + (g.ab ?? 0),
                  h: acc.h + (g.h ?? 0),
                  hr: acc.hr + (g.hr ?? 0),
                  rbi: acc.rbi + (g.rbi ?? 0),
                  bb: acc.bb + (g.bb ?? 0),
                  // NOTE: was reading g.so, but the actual column on game_stats
                  // is `k` (batting strikeouts — see game_stats schema: k is
                  // grouped with batting columns, k_p is the separate pitching-
                  // strikeouts column). g.so was always undefined, so this
                  // total silently stayed 0 regardless of real data.
                  so: acc.so + (g.k ?? 0),
                  sb: acc.sb + (g.sb ?? 0),
                  doubles: acc.doubles + (g.doubles ?? 0),
                  triples: acc.triples + (g.triples ?? 0),
                  runs: acc.runs + (g.runs ?? 0),
                  hbp: acc.hbp + (g.hbp ?? 0),
                }), { ab: 0, h: 0, hr: 0, rbi: 0, bb: 0, so: 0, sb: 0, doubles: 0, triples: 0, runs: 0, hbp: 0 })

                const avg = totals.ab > 0 ? (totals.h / totals.ab).toFixed(3).replace('0.', '.') : '.000'
                // OBP now counts hit-by-pitch. Sacrifice flies are not tracked, so
                // this is very close to, but not exactly, the official formula.
                const fmt = (n: number) => n.toFixed(3).replace(/^0\./, '.')
                const plateApps = totals.ab + totals.bb + totals.hbp
                const obpValue = plateApps > 0 ? (totals.h + totals.bb + totals.hbp) / plateApps : 0
                const totalBases = totals.h + totals.doubles + 2 * totals.triples + 3 * totals.hr
                const slgValue = totals.ab > 0 ? totalBases / totals.ab : 0
                const obp = totals.ab > 0 ? fmt(obpValue) : '.000'
                const slg = totals.ab > 0 ? fmt(slgValue) : '.000'
                const ops = totals.ab > 0 ? fmt(obpValue + slgValue) : '.000'

                return (
                  <div key={seasonKey} className={styles.seasonBlock}>
                    <div className={styles.seasonHeader}>
                      <span className={styles.seasonName}>{seasonKey}</span>
                      <span className={styles.seasonGames}>{games.length} games</span>
                    </div>
                    <div className={styles.seasonStats} style={{ flexWrap: 'wrap' }}>
                      {[
                        { label: 'AVG', value: avg },
                        { label: 'OBP', value: obp },
                        { label: 'SLG', value: slg },
                        { label: 'OPS', value: ops },
                        { label: 'AB', value: totals.ab },
                        { label: 'H', value: totals.h },
                        { label: '2B', value: totals.doubles },
                        { label: '3B', value: totals.triples },
                        { label: 'HR', value: totals.hr },
                        { label: 'RBI', value: totals.rbi },
                        { label: 'R', value: totals.runs },
                        { label: 'BB', value: totals.bb },
                        { label: 'SO', value: totals.so },
                        { label: 'HBP', value: totals.hbp },
                        { label: 'SB', value: totals.sb },
                      ].map(({ label, value }) => (
                        <div key={label} className={styles.seasonStat}>
                          <div className={styles.seasonStatVal}>{value}</div>
                          <div className={styles.seasonStatLbl}>{label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })()}

        {/* Footer */}
        <div className={styles.footer}>
          <div className={styles.footerLogo}>Diamond IQ</div>
          <p className={styles.footerText}>
            Want your own verified profile? Coaches and scouts are already looking.
          </p>
          <div className={styles.footerStoreBtns}>
            <a href="https://apps.apple.com/app/id6765897916" className={styles.footerStoreBtn} target="_blank" rel="noopener noreferrer">
              <span className={styles.footerStoreBtnIcon}>🍎</span>
              <span className={styles.footerStoreBtnText}>
                <span className={styles.footerStoreBtnSmall}>Download on the</span>
                <span className={styles.footerStoreBtnBig}>App Store</span>
              </span>
            </a>
            <a href="https://play.google.com/store/apps/details?id=com.diqbaseball.app" className={styles.footerStoreBtn} target="_blank" rel="noopener noreferrer">
              <span className={styles.footerStoreBtnIcon}>▶</span>
              <span className={styles.footerStoreBtnText}>
                <span className={styles.footerStoreBtnSmall}>Get it on</span>
                <span className={styles.footerStoreBtnBig}>Google Play</span>
              </span>
            </a>
          </div>
          <p className={styles.footerText} style={{ marginTop: 12 }}>
            <a href="https://iqbio.io" className={styles.footerLink}>Learn more at iqbio.io →</a>
          </p>
        </div>
      </div>
    </div>
  )
}
