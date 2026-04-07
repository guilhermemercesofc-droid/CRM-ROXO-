import { KanbanBoard } from './kanban-board'
import { StageManager } from './stage-manager'
import { isPreviewMode, mockStages, mockContacts, MOCK_WORKSPACE_ID } from '@/lib/preview'

export default async function PipelinePage() {
  let stages = mockStages
  let contacts = mockContacts as typeof mockContacts
  let workspaceId = MOCK_WORKSPACE_ID

  if (!isPreviewMode) {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: profile } = await supabase
      .from('users')
      .select('workspace_id')
      .eq('id', user!.id)
      .single()

    workspaceId = profile!.workspace_id

    const [{ data: s }, { data: c }] = await Promise.all([
      supabase.from('pipeline_stages').select('*').eq('workspace_id', workspaceId).order('order', { ascending: true }),
      supabase.from('contacts').select('*').eq('workspace_id', workspaceId),
    ])

    stages = (s ?? []) as typeof mockStages
    contacts = (c ?? []) as typeof mockContacts
  }

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center justify-between px-6 h-14 flex-shrink-0"
        style={{ background: 'linear-gradient(135deg, #2e1065 0%, #1e1b4b 100%)' }}
      >
        <h1 className="text-lg font-semibold text-white">Pipeline</h1>
        <span className="text-purple-200/70 text-sm">{contacts.length} leads</span>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Kanban */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <KanbanBoard initialStages={stages} initialContacts={contacts} workspaceId={workspaceId} />
        </div>

        {/* Stage manager sidebar */}
        <div className="w-72 flex-shrink-0 border-l border-gray-200 bg-gray-50 overflow-y-auto p-4">
          <StageManager initialStages={stages} workspaceId={workspaceId} />
        </div>
      </div>
    </div>
  )
}
