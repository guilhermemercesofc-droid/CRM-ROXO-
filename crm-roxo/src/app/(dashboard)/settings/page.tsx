import { SettingsForm } from './settings-form'
import { isPreviewMode, mockProfile, mockWorkspace } from '@/lib/preview'

export default async function SettingsPage() {
  let profile = mockProfile as typeof mockProfile & { workspaces?: typeof mockWorkspace }
  let workspace = mockWorkspace
  let agents: { id: string; email: string; full_name: string | null; role: string; created_at: string }[] = [{ ...mockProfile, created_at: new Date().toISOString() }]

  if (!isPreviewMode) {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: p } = await supabase
      .from('users')
      .select('*, workspaces(*)')
      .eq('id', user!.id)
      .single()

    profile = p as typeof profile
    workspace = (p as Record<string, unknown> & { workspaces?: typeof mockWorkspace }).workspaces ?? mockWorkspace

    const { data: a } = await supabase
      .from('users')
      .select('id, email, full_name, role, created_at')
      .eq('workspace_id', profile.workspace_id)
      .order('created_at', { ascending: true })

    agents = (a ?? []) as { id: string; email: string; full_name: string | null; role: string; created_at: string }[]
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 h-14 flex items-center border-b border-gray-200 bg-white">
        <h1 className="text-lg font-semibold text-gray-900">Configurações</h1>
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        <SettingsForm
          profile={profile}
          workspace={workspace}
          agents={agents}
          isAdmin={profile.role === 'admin'}
        />
      </div>
    </div>
  )
}
