'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatDate } from '@/lib/utils'

type Agent = { id: string; email: string; full_name: string | null; role: string; created_at: string }

export function SettingsForm({
  profile,
  workspace,
  agents,
  isAdmin,
}: {
  profile: { id: string; full_name: string | null; email: string; workspace_id: string }
  workspace: { id: string; name: string }
  agents: Agent[]
  isAdmin: boolean
}) {
  const [fullName, setFullName] = useState(profile.full_name ?? '')
  const [workspaceName, setWorkspaceName] = useState(workspace.name)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const supabase = createClient()

    await Promise.all([
      supabase.from('users').update({ full_name: fullName }).eq('id', profile.id),
      isAdmin
        ? supabase.from('workspaces').update({ name: workspaceName }).eq('id', workspace.id)
        : Promise.resolve(),
    ])

    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="max-w-2xl space-y-8">
      {/* Profile */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Seu perfil</h2>
        <form onSubmit={saveProfile} className="space-y-4">
          <Input
            label="Nome completo"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <p className="mt-1.5 text-sm text-gray-500">{profile.email}</p>
          </div>
          {isAdmin && (
            <Input
              label="Nome do workspace"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
            />
          )}
          <Button type="submit" loading={saving}>
            {saved ? 'Salvo!' : 'Salvar alterações'}
          </Button>
        </form>
      </div>

      {/* Team */}
      {isAdmin && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Equipe ({agents.length})</h2>
          <div className="space-y-3">
            {agents.map((agent) => (
              <div key={agent.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="font-medium text-gray-900 text-sm">{agent.full_name ?? agent.email}</p>
                  <p className="text-xs text-gray-500">{agent.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium
                    ${agent.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                    {agent.role === 'admin' ? 'Admin' : 'Agente'}
                  </span>
                  <span className="text-xs text-gray-400">{formatDate(agent.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
