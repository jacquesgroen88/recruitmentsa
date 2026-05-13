import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// Uses service role key — bypasses RLS for initial setup only
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 50)
}

export async function POST(req: Request) {
  const { userId, email, fullName, agencyName } = await req.json()

  if (!userId || !email || !fullName || !agencyName) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // Generate a unique slug for the agency
  const baseSlug = slugify(agencyName)
  const slug = `${baseSlug}-${userId.substring(0, 6)}`

  // Create agency record
  const { data: agency, error: agencyError } = await supabaseAdmin
    .from('agencies')
    .insert({
      name: agencyName,
      slug,
      email,
      plan: 'agency', // 60-day trial — full access
      plan_expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .select('id')
    .single()

  if (agencyError) {
    return NextResponse.json({ error: agencyError.message }, { status: 500 })
  }

  // Create user record linked to agency
  const { error: userError } = await supabaseAdmin
    .from('users')
    .insert({
      id: userId,
      agency_id: agency.id,
      email,
      full_name: fullName,
      role: 'owner',
    })

  if (userError) {
    // Roll back agency creation
    await supabaseAdmin.from('agencies').delete().eq('id', agency.id)
    return NextResponse.json({ error: userError.message }, { status: 500 })
  }

  return NextResponse.json({ agencyId: agency.id })
}
