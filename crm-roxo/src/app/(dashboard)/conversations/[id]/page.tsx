import { notFound, redirect } from 'next/navigation'
import { ChatView } from './chat-view'
import { isPreviewMode, mockConversations, mockMessages, mockProfile } from '@/lib/preview'

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  if (isPreviewMode) {
    const conversation = mockConversations.find((c) => c.id === id)
    if (!conversation) notFound()

    return (
      <ChatView
        conversation={conversation}
        initialMessages={mockMessages.filter((m) => m.conversation_id === id)}
        agents={[mockProfile]}
        currentUserId={mockProfile.id}
        currentUserName={mockProfile.full_name}
      />
    )
  }

  const { createClient } = await import('@/lib/supabase/server')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('workspace_id, role, full_name')
    .eq('id', user.id)
    .single()

  const { data: conversation } = await supabase
    .from('conversations')
    .select(`*, contacts (*), channels (id, name, type)`)
    .eq('id', id)
    .eq('workspace_id', profile!.workspace_id)
    .single()

  if (!conversation) notFound()

  const { data: messages } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', id)
    .order('created_at', { ascending: true })

  const { data: agents } = await supabase
    .from('users')
    .select('id, full_name, email')
    .eq('workspace_id', profile!.workspace_id)

  return (
    <ChatView
      conversation={conversation}
      initialMessages={messages ?? []}
      agents={agents ?? []}
      currentUserId={user.id}
      currentUserName={profile?.full_name ?? user.email ?? 'Agente'}
    />
  )
}
