import { isPreviewMode, mockWorkspace } from '@/lib/preview'
import { formatDate } from '@/lib/utils'

export default async function AdminPage() {
  if (!isPreviewMode) {
    const { redirect } = await import('next/navigation')
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user!.id)
      .single()

    if (profile?.role !== 'admin') redirect('/conversations')
  }

  const stats = [
    { label: 'Workspaces', value: isPreviewMode ? 1 : 0 },
    { label: 'Usuários', value: isPreviewMode ? 3 : 0 },
    { label: 'Conversas', value: isPreviewMode ? 12 : 0 },
  ]

  const recentWorkspaces = [mockWorkspace]

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 h-14 flex items-center border-b border-gray-200 bg-white">
        <h1 className="text-lg font-semibold text-gray-900">Painel Admin</h1>
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl space-y-6">
          <div className="grid grid-cols-3 gap-4">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-5">
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-gray-200">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Workspaces recentes</h2>
            </div>
            <div className="divide-y divide-gray-50">
              {recentWorkspaces.map((ws) => (
                <div key={ws.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{ws.name}</p>
                    <p className="text-xs text-gray-500">{ws.id}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs px-2 py-1 rounded-full font-medium bg-green-100 text-green-700">
                      Ativo
                    </span>
                    <span className="text-xs text-gray-400">{formatDate(ws.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
