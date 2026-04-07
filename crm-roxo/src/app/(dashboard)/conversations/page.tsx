import { ConversationList } from './conversation-list'
import { isPreviewMode, mockConversations, MOCK_WORKSPACE_ID } from '@/lib/preview'

export default async function ConversationsPage() {
  let conversations = mockConversations as typeof mockConversations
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

    if (!profile) {
      const { redirect } = await import('next/navigation')
      redirect('/register')
    }

    workspaceId = profile!.workspace_id

    const { data } = await supabase
      .from('conversations')
      .select(`
        *,
        contacts (id, name, phone, instagram_username, channel_origin),
        channels (id, name, type),
        messages (content, created_at, role)
      `)
      .eq('workspace_id', workspaceId)
      .eq('status', 'open')
      .order('last_message_at', { ascending: false })

    conversations = (data ?? []) as typeof mockConversations
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 h-14 border-b border-gray-200 bg-white">
        <h1 className="text-lg font-semibold text-gray-900">Conversas</h1>
        <span className="text-sm text-gray-500">{conversations.length} abertas</span>
      </div>
      <ConversationList
        initialConversations={conversations}
        workspaceId={workspaceId}
      />
    </div>
  )
}
