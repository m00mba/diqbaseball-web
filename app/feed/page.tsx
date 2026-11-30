'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const NAVY = '#042C53'
const PAGE = 20

const TYPE_LABELS: Record<string, { label: string; bg: string; color: string }> = {
  stat_update: { label: 'Stat Update', bg: '#EAF3DE', color: '#27500A' },
  video: { label: 'Video', bg: '#E6F1FB', color: '#0C447C' },
  photo: { label: 'Photo', bg: '#E6F1FB', color: '#0C447C' },
  coach_post: { label: 'Coach Post', bg: '#FAEEDA', color: '#633806' },
  game_result: { label: 'Game Result', bg: '#EEEDFE', color: '#3C3489' },
  player_request: { label: 'Looking for Player', bg: '#FFF3CD', color: '#856404' },
  guest_available: { label: 'Available for Guest Play', bg: '#D4EDDA', color: '#155724' },
  facility_sessions: { label: 'Open Sessions', bg: '#E8F4FD', color: '#0C447C' },
  facility_spotlight: { label: 'Player Spotlight', bg: '#FFF8E7', color: '#856404' },
  facility_equipment: { label: 'New Equipment', bg: '#EAF3DE', color: '#27500A' },
}

type Post = {
  id: string
  content: string | null
  post_type: string
  stat_tags: { label: string; value: string }[] | null
  like_count: number | null
  comment_count: number | null
  created_at: string
  media_url: string | null
  author: { id: string; name: string | null; role: string | null; verified: boolean | null } | null
  tagged_player: { diq_score: number | null; public_slug: string | null } | null
}

// Older media links include the :5052 port; the proxy serves them on the standard port.
function fixUrl(url: string): string {
  return url.replace('https://drive.42labs.org:5052', 'https://drive.42labs.org')
}

function timeAgo(iso: string): string {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`
  return new Date(iso).toLocaleDateString()
}

function initials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')
}

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [more, setMore] = useState(true)
  const [error, setError] = useState(false)
  const [playing, setPlaying] = useState<Record<string, boolean>>({})

  const load = useCallback(async (offset: number) => {
    setLoading(true)
    setError(false)
    try {
      const { data, error: err } = await supabase
        .from('posts')
        .select(`
          id, content, post_type, stat_tags, like_count, comment_count, created_at, media_url,
          author:users!author_id(id, name, role, verified),
          tagged_player:player_profiles!tagged_player_id(diq_score, public_slug)
        `)
        .eq('status', 'published')
        .in('visibility', ['everyone', 'scouts_coaches'])
        .order('created_at', { ascending: false })
        .range(offset, offset + PAGE - 1)
      if (err) throw err
      const rows = (data ?? []) as unknown as Post[]
      setPosts((prev) => (offset === 0 ? rows : [...prev, ...rows]))
      setMore(rows.length === PAGE)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }: { data: { session: unknown } }) => {
      if (!data.session) {
        window.location.href = '/signin?next=/feed'
        return
      }
      setReady(true)
      load(0)
    })
  }, [load])

  async function signOut() {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  if (!ready) return <main style={{ padding: 32, fontFamily: 'system-ui, sans-serif', color: '#73726c' }}>Loading...</main>

  return (
    <main style={{ maxWidth: 680, margin: '0 auto', padding: '24px 16px 64px', fontFamily: '-apple-system, system-ui, Segoe UI, Roboto, sans-serif', color: '#1a1a1a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <a href="/" style={{ color: NAVY, fontSize: 14, textDecoration: 'none' }}>&larr; Diamond IQ Baseball</a>
        <div style={{ fontSize: 14 }}>
          <a href="/rankings" style={{ color: NAVY, marginRight: 14 }}>Rankings</a>
          <button onClick={signOut} style={{ background: 'none', border: 'none', color: NAVY, cursor: 'pointer', fontSize: 14, padding: 0 }}>Sign out</button>
        </div>
      </div>
      <h1 style={{ color: NAVY, fontSize: 28, margin: '8px 0 4px' }}>Feed</h1>
      <p style={{ color: '#73726c', fontSize: 13, margin: '0 0 20px' }}>View-only. To post, like or message, use the Diamond IQ app.</p>

      {error && <p style={{ color: '#a32d2d' }}>The feed could not be loaded right now. Please try again in a moment.</p>}
      {!error && !loading && posts.length === 0 && <p style={{ color: '#73726c' }}>No posts to show yet.</p>}

      {posts.map((p) => {
        const style = TYPE_LABELS[p.post_type] ?? TYPE_LABELS.stat_update
        const name = p.author?.name ?? 'Unknown'
        const media = p.media_url ? fixUrl(p.media_url) : null
        const slug = p.author?.role === 'player' ? p.tagged_player?.public_slug : null
        return (
          <article key={p.id} style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 12, padding: 16, marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 19, background: '#E6F1FB', color: '#0C447C', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 }}>{initials(name)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>
                  {slug ? <a href={`/player/${slug}`} style={{ color: '#185FA5', textDecoration: 'none' }}>{name}</a> : name}
                  {p.author?.verified && (p.author.role === 'coach' || p.author.role === 'scout') && (
                    <span style={{ marginLeft: 6, background: '#185FA5', color: '#fff', fontSize: 10, fontWeight: 700, borderRadius: 10, padding: '1px 6px' }}>Verified</span>
                  )}
                  {p.tagged_player?.diq_score ? <span style={{ marginLeft: 8, fontSize: 12, color: NAVY }}>DIQ {Number(p.tagged_player.diq_score).toFixed(1)}</span> : null}
                </div>
                <div style={{ fontSize: 12, color: '#73726c' }}>{timeAgo(p.created_at)}</div>
              </div>
              <span style={{ background: style.bg, color: style.color, fontSize: 11, fontWeight: 600, borderRadius: 6, padding: '3px 8px' }}>{style.label}</span>
            </div>

            {p.content && <p style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{p.content}</p>}

            {(p.stat_tags ?? []).length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {(p.stat_tags ?? []).map((t, i) => (
                  <span key={i} style={{ fontSize: 12, background: '#f4f7fb', borderRadius: 6, padding: '3px 8px', color: NAVY }}>{t.label}: {t.value}</span>
                ))}
              </div>
            )}

            {media && p.post_type === 'photo' && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={media} alt="" loading="lazy" style={{ width: '100%', borderRadius: 8, display: 'block' }} />
            )}
            {media && p.post_type === 'video' && (
              playing[p.id] ? (
                <video src={media} controls autoPlay playsInline style={{ width: '100%', borderRadius: 8, background: '#000', display: 'block' }} />
              ) : (
                <button onClick={() => setPlaying((prev) => ({ ...prev, [p.id]: true }))}
                  style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: 8, border: 'none', background: '#0b2239', color: '#fff', fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>
                  &#9654; Play video
                </button>
              )
            )}

            <div style={{ marginTop: 10, fontSize: 12, color: '#73726c' }}>
              {p.like_count ?? 0} likes &middot; {p.comment_count ?? 0} comments
            </div>
          </article>
        )
      })}

      {loading && <p style={{ color: '#73726c' }}>Loading...</p>}
      {!loading && !error && more && posts.length > 0 && (
        <button onClick={() => load(posts.length)} style={{ display: 'block', margin: '8px auto', padding: '10px 22px', borderRadius: 8, border: `1px solid ${NAVY}`, background: '#fff', color: NAVY, fontWeight: 600, cursor: 'pointer' }}>Load more</button>
      )}
    </main>
  )
}
