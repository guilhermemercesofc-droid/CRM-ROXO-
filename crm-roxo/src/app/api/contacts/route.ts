import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase.from('users').select('workspace_id, full_name, email').eq('id', user.id).single()
  if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 })

  const body = await request.json()
  const { name, phone, email, product, deal_value, pipeline_stage_id, source } = body

  if (!name?.trim()) return NextResponse.json({ error: 'Nome obrigatório' }, { status: 400 })

  const svc = createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: contact, error } = await svc
    .from('contacts')
    .insert({
      workspace_id: profile.workspace_id,
      name: name.trim(),
      phone: phone?.trim() || null,
      email: email?.trim() || null,
      product: product?.trim() || null,
      deal_value: deal_value ? parseFloat(String(deal_value).replace(',', '.')) : null,
      pipeline_stage_id: pipeline_stage_id || null,
      source: source || null,
      channel_origin: null,
    })
    .select()
    .single()

  if (error || !contact) return NextResponse.json({ error: error?.message ?? 'Erro ao criar contato' }, { status: 500 })

  // Log activity
  await svc.from('activity_logs').insert({
    workspace_id: profile.workspace_id,
    contact_id: contact.id,
    user_id: user.id,
    type: 'created',
    description: `Contato criado manualmente por ${profile.full_name ?? profile.email}`,
  })

  if (pipeline_stage_id) {
    await svc.from('activity_logs').insert({
      workspace_id: profile.workspace_id,
      contact_id: contact.id,
      user_id: user.id,
      type: 'stage_change',
      description: `Adicionado à etapa do pipeline`,
    })
  }

  return NextResponse.json({ ok: true, contact })
}
