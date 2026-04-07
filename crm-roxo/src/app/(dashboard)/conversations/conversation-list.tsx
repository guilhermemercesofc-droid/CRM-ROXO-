'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { cn, formatDate, getInitials } from '@/lib/utils'
import { MessageSquare } from 'lucide-react'

import { createClient } from '@/lib/supabase/client'

const supabaseReady =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('http') &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.startsWith('your_')

type ConversationWithRelations = {
  id: string
  contact_id: string
  workspace_id: string
  channel_id: string
  status: 'open' | 'closed'
  assigned_to: string | null
  created_at: string
  last_message_at: string | null
  contacts: { id: string; name: string; phone: string | null; instagram_username: string | null; channel_origin: string | null } | null
  channels: { id: string; name: string; type: string } | null
  messages: { content: string; created_at: string; role: string }[]
}

export function ConversationList({
  initialConversations,
  workspaceId,
}: {
  initialConversations: ConversationWithRelations[]
  workspaceId: string
}) {
  const [conversations, setConversations] = useState(initialConversations)

  useEffect(() => {
    if (!supabaseReady) return

    const supabase = createClient()

    const channel = supabase
      .channel('conversations-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `workspace_id=eq.${workspaceId}`,
        },
        async () => {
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

          if (data) setConversations(data as ConversationWithRelations[])
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [workspaceId])

  if (conversations.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
          <MessageSquare className="w-8 h-8 text-gray-400" />
        </div>
        <p className="text-gray-900 font-medium">Nenhuma conversa aberta</p>
        <p className="text-sm text-gray-500 mt-1">As mensagens aparecerão aqui em tempo real</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto divide-y divide-gray-100 bg-white">
      {conversations.map((conv) => {
        const contact = conv.contacts
        const lastMessage = conv.messages?.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )[0]
        const channelType = conv.channels?.type

        return (
          <Link
            key={conv.id}
            href={`/conversations/${conv.id}`}
            className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors"
          >
            {/* Avatar */}
            <div className="w-11 h-11 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-semibold text-sm flex-shrink-0">
              {contact ? getInitials(contact.name) : '?'}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-gray-900 truncate">
                  {contact?.name ?? 'Desconhecido'}
                </span>
                <span className="text-xs text-gray-400 flex-shrink-0">
                  {conv.last_message_at ? formatDate(conv.last_message_at) : ''}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded font-medium',
                    channelType === 'whatsapp'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-pink-100 text-pink-700'
                  )}
                >
                  {channelType === 'whatsapp' ? '📱 WhatsApp' : '📸 Instagram'}
                </span>
                <span className="text-sm text-gray-500 truncate">
                  {lastMessage?.role === 'agent' && '→ '}
                  {lastMessage?.content ?? ''}
                </span>
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
