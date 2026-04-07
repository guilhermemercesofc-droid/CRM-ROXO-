import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('users').select('workspace_id').eq('id', user.id).single()
  if (!profile) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { contactId, type, description } = await request.json()
  if (!contactId || !type || !description) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  // Use service role to bypass RLS
  const svc = createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  await svc.from('activity_logs').insert({
    workspace_id: profile.workspace_id,
    contact_id: contactId,
    user_id: user.id,
    type,
    description,
  })

  return NextResponse.json({ ok: true })
}
