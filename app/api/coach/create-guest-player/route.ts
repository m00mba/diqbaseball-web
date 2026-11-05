// guest-player-route
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'crypto'

const adminClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

// Guest accounts use this address space. Nothing is ever sent to these addresses.
const GUEST_DOMAIN = 'guest.diqbaseball.com'
const MAX_GUESTS_PER_COACH = 150

function cleanName(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value
    .normalize('NFKC')
    .replace(/[^A-Za-zÀ-ɏ\s'’.-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
}

function emailPart(value: string): string {
  const folded = value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
  return folded || 'player'
}

export async function POST(req: NextRequest) {
  try {
    // 1. The caller must be a signed-in, approved coach with a coach profile.
    const header = req.headers.get('authorization') || ''
    const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : ''
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: authData, error: authError } = await adminClient.auth.getUser(token)
    const caller = authData?.user
    if (authError || !caller) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: callerRow } = await adminClient
      .from('users')
      .select('role, verified')
      .eq('id', caller.id)
      .maybeSingle()
    if (!callerRow || callerRow.role !== 'coach' || callerRow.verified !== true) {
      return NextResponse.json({ error: 'Only approved coaches can add guest players' }, { status: 403 })
    }

    const { data: coachProfile } = await adminClient
      .from('coach_profiles')
      .select('id')
      .eq('user_id', caller.id)
      .maybeSingle()
    if (!coachProfile) return NextResponse.json({ error: 'No coach profile found' }, { status: 400 })

    // 2. Input.
    const body = await req.json()
    const firstName = cleanName(body?.firstName)
    const lastName = cleanName(body?.lastName)
    if (!firstName || !lastName) {
      return NextResponse.json({ error: 'First and last name are required' }, { status: 400 })
    }
    const fullName = `${firstName} ${lastName}`

    // 3. Per-coach cap on guest players, so this can't be used to mass-create accounts.
    const { data: rosterRows } = await adminClient
      .from('coach_players')
      .select('player:player_profiles(user:users(email))')
      .eq('coach_id', coachProfile.id)
    const guestCount = (rosterRows ?? []).filter((r: any) => {
      const p = Array.isArray(r.player) ? r.player[0] : r.player
      const u = Array.isArray(p?.user) ? p.user[0] : p?.user
      return typeof u?.email === 'string' && u.email.endsWith('@' + GUEST_DOMAIN)
    }).length
    if (guestCount >= MAX_GUESTS_PER_COACH) {
      return NextResponse.json({ error: 'Guest player limit reached for this coach' }, { status: 429 })
    }

    // 4. Find the same guest (re-uploads) or create a new one.
    const base = `${emailPart(firstName)}.${emailPart(lastName)}`
    let userId: string | null = null
    let playerId: string | null = null
    let email = ''
    let reused = false

    for (let n = 1; n <= 20; n++) {
      email = `${base}${n === 1 ? '' : n}@${GUEST_DOMAIN}`

      const { data: existing } = await adminClient
        .from('users')
        .select('id, name, role, player_profile:player_profiles(id)')
        .eq('email', email)
        .maybeSingle()

      if (existing) {
        const existingProfile: any = Array.isArray(existing.player_profile)
          ? existing.player_profile[0]
          : existing.player_profile
        const sameName = String(existing.name ?? '').trim().toLowerCase() === fullName.toLowerCase()
        if (existing.role === 'player' && existingProfile?.id && sameName) {
          userId = existing.id
          playerId = existingProfile.id
          reused = true
          break
        }
        continue // a different person with a similar name: try the next number
      }

      // Unusable random password: nobody can sign in until the account is claimed.
      const password = randomBytes(24).toString('hex')
      const { data: created, error: createError } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { placeholder: true },
      })
      if (createError || !created?.user) {
        if (/already|registered|exists/i.test(createError?.message ?? '')) continue
        throw new Error(createError?.message ?? 'Could not create guest account')
      }
      const newUserId = created.user.id

      const { error: userError } = await adminClient
        .from('users')
        .insert({ id: newUserId, name: fullName, email, role: 'player' })
      if (userError) {
        await adminClient.auth.admin.deleteUser(newUserId)
        throw new Error(userError.message)
      }

      // Private by default: visible to approved coaches and scouts only, no public page.
      const { data: profile, error: profileError } = await adminClient
        .from('player_profiles')
        .insert({ user_id: newUserId, profile_visibility: 'coaches_scouts' })
        .select('id')
        .single()
      if (profileError || !profile) {
        await adminClient.from('users').delete().eq('id', newUserId)
        await adminClient.auth.admin.deleteUser(newUserId)
        throw new Error(profileError?.message ?? 'Could not create guest profile')
      }

      userId = newUserId
      playerId = profile.id
      break
    }

    if (!playerId) {
      return NextResponse.json({ error: 'Could not find a free guest address' }, { status: 409 })
    }

    // 5. Add to this coach's roster (same format the dashboard uses).
    const { error: rosterError } = await adminClient
      .from('coach_players')
      .upsert(
        { coach_id: coachProfile.id, player_id: playerId },
        { onConflict: 'coach_id,player_id', ignoreDuplicates: true }
      )
    if (rosterError) throw new Error(rosterError.message)

    return NextResponse.json({ success: true, playerId, userId, email, reused })
  } catch (error: unknown) {
    console.error('create-guest-player failed:', error)
    return NextResponse.json({ error: 'Could not create guest player' }, { status: 500 })
  }
}
