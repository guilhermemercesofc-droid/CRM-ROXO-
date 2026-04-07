'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

const supabaseReady =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('http') &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.startsWith('your_')
import { cn, formatFullDate, getInitials } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Send, User } from 'lucide-react'
import type { Message } from '@/types/database'

type Agent = { id: string; full_name: string | null; email: string }

type ConversationWithRelations = {
  id: string
  contact_id: string
  workspace_id: string
  channel_id: string
  status: 'open' | 'closed'
  assigned_to: string | null
  contacts: {
    id: string
    name: string
    phone: string | null
    instagram_username: string | null
    channel_origin: string | null
  } | null
  channels: { id: string; name: string; type: string } | null
}

export function ChatView({
  conversation,
  initialMessages,
  agents,
  currentUserId,
  currentUserName,
}: {
  conversation: ConversationWithRelations
  initialMessages: Message[]
  agents: Agent[]
  currentUserId: string
  currentUserName: string
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState(conversation.status)
  const [assignedTo, setAssignedTo] = useState(conversation.assigned_to)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!supabaseReady) return

    const supabase = createClient()

    const channel = supabase
      .channel(`chat-${conversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          setMessages((prev) => {
            if (prev.find((m) => m.id === payload.new.id)) return prev
            return [...prev, payload.new as Message]
          })
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [conversation.id])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim() || sending) return

    const content = text.trim()
    setText('')
    setSending(true)

    // In preview mode, just add the message locally
    if (!supabaseReady) {
      setMessages((prev) => [...prev, {
        id: `preview-${Date.now()}`,
        conversation_id: conversation.id,
        role: 'agent',
        content,
        media_url: null,
        media_type: null,
        external_id: null,
        created_at: new Date().toISOString(),
      }])
      setSending(false)
      return
    }

    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: conversation.id,
        content,
        agentName: currentUserName,
      }),
    })

    if (!res.ok) {
      setText(content)
    }

    setSending(false)
  }

  async function toggleStatus() {
    const newStatus = status === 'open' ? 'closed' : 'open'
    setStatus(newStatus)
    if (!supabaseReady) return
    const supabase = createClient()
    await supabase
      .from('conversations')
      .update({ status: newStatus })
      .eq('id', conversation.id)
  }

  async function assignAgent(agentId: string) {
    setAssignedTo(agentId || null)
    if (!supabaseReady) return
    const supabase = createClient()
    await supabase
      .from('conversations')
      .update({ assigned_to: agentId || null })
      .eq('id', conversation.id)
  }

  const contact = conversation.contacts
  const channelType = conversation.channels?.type

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-4 px-4 h-14 border-b border-gray-200 bg-white flex-shrink-0">
        <Link href="/conversations" className="text-gray-500 hover:text-gray-700">
          <ArrowLeft className="w-5 h-5" />
        </Link>

        <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-semibold text-sm flex-shrink-0">
          {contact ? getInitials(contact.name) : '?'}
        </div>

        <div className="flex-1 min-w-0">
          <Link
            href={`/contacts/${contact?.id}`}
            className="font-medium text-gray-900 hover:text-purple-600 truncate block"
          >
            {contact?.name ?? 'Desconhecido'}
          </Link>
          <p className="text-xs text-gray-500">
            {channelType === 'whatsapp' ? `📱 ${contact?.phone ?? ''}` : `📸 @${contact?.instagram_username ?? ''}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Assign */}
          <select
            value={assignedTo ?? ''}
            onChange={(e) => assignAgent(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
          >
            <option value="">Sem atribuição</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.full_name ?? a.email}
              </option>
            ))}
          </select>

          <Button
            size="sm"
            variant={status === 'open' ? 'secondary' : 'primary'}
            onClick={toggleStatus}
          >
            {status === 'open' ? 'Fechar' : 'Reabrir'}
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn('flex', msg.role === 'agent' ? 'justify-end' : 'justify-start')}
          >
            <div
              className={cn(
                'max-w-[70%] rounded-2xl px-4 py-2.5 text-sm',
                msg.role === 'agent'
                  ? 'bg-purple-600 text-white rounded-br-sm'
                  : 'bg-white text-gray-900 shadow-sm border border-gray-100 rounded-bl-sm'
              )}
            >
              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
              <p
                className={cn(
                  'text-xs mt-1',
                  msg.role === 'agent' ? 'text-purple-200' : 'text-gray-400'
                )}
              >
                {formatFullDate(msg.created_at)}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {status === 'open' && (
        <form
          onSubmit={sendMessage}
          className="flex items-end gap-3 px-4 py-3 border-t border-gray-200 bg-white flex-shrink-0"
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendMessage(e as unknown as React.FormEvent)
              }
            }}
            placeholder="Digite sua mensagem..."
            rows={1}
            className="flex-1 resize-none rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20 max-h-32"
          />
          <Button type="submit" disabled={!text.trim()} loading={sending} size="md">
            <Send className="w-4 h-4" />
          </Button>
        </form>
      )}

      {status === 'closed' && (
        <div className="px-4 py-3 border-t border-gray-200 bg-gray-50 text-center">
          <p className="text-sm text-gray-500">
            Esta conversa está fechada.{' '}
            <button onClick={toggleStatus} className="text-purple-600 hover:underline font-medium">
              Reabrir
            </button>
          </p>
        </div>
      )}
    </div>
  )
}
