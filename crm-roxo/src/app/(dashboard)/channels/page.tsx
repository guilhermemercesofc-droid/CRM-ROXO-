import { ChannelsView } from './channels-view'
import { isPreviewMode, mockChannels, MOCK_WORKSPACE_ID } from '@/lib/preview'

export default async function ChannelsPage() {
  let channels = mockChannels as typeof mockChannels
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

    const { data } = await supabase
      .from('channels')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })

    channels = (data ?? []) as typeof mockChannels
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 h-14 border-b border-gray-200 bg-white">
        <h1 className="text-lg font-semibold text-gray-900">Canais</h1>
      </div>
      <ChannelsView initialChannels={channels} workspaceId={workspaceId} />
    </div>
  )
}
