import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export async function POST(request: NextRequest) {
  const { name, workspaceName, email, password } = await request.json()

  if (!name || !workspaceName || !email || !password) {
    return NextResponse.json({ error: 'Campos obrigatórios faltando.' }, { status: 400 })
  }

  // Service role bypasses RLS — safe for server-side only
  const supabase = createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // 1. Create auth user
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // auto-confirm, skip email verification
  })

  if (authError || !authData.user) {
    return NextResponse.json({ error: authError?.message ?? 'Erro ao criar conta.' }, { status: 400 })
  }

  const userId = authData.user.id

  // 2. Create workspace
  const { data: workspace, error: wsError } = await supabase
    .from('workspaces')
    .insert({ name: workspaceName, owner_id: userId })
    .select()
    .single()

  if (wsError || !workspace) {
    await supabase.auth.admin.deleteUser(userId)
    return NextResponse.json({ error: 'Erro ao criar workspace.' }, { status: 500 })
  }

  // 3. Create user profile
  const { error: userError } = await supabase.from('users').insert({
    id: userId,
    email,
    workspace_id: workspace.id,
    role: 'admin',
    full_name: name,
  })

  if (userError) {
    await supabase.auth.admin.deleteUser(userId)
    return NextResponse.json({ error: 'Erro ao criar perfil.' }, { status: 500 })
  }

  // 4. Default pipeline stages
  await supabase.from('pipeline_stages').insert([
    { workspace_id: workspace.id, name: 'Novo Lead', order: 1, color: '#8B5CF6' },
    { workspace_id: workspace.id, name: 'Em Contato', order: 2, color: '#3B82F6' },
    { workspace_id: workspace.id, name: 'Proposta Enviada', order: 3, color: '#F59E0B' },
    { workspace_id: workspace.id, name: 'Fechado', order: 4, color: '#10B981' },
  ])

  return NextResponse.json({ ok: true })
}
