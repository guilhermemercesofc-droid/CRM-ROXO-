import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { formatFullDate, getInitials } from '@/lib/utils'
import { ContactNotes } from './contact-notes'
import { ContactStage } from './contact-stage'
import { ActivityLog } from './activity-log'
import { ArrowLeft, MessageSquare, Mail, Package } from 'lucide-react'
import { isPreviewMode, mockContacts, mockConversations, mockStages, mockProfile } from '@/lib/preview'

export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  if (isPreviewMode) {
    const contact = mockContacts.find((c) => c.id === id)
    if (!contact) notFound()
    const conversations = mockConversations.filter((c) => c.contact_id === id)
    return (
      <ContactPageContent
        contact={contact}
        conversations={conversations}
        notes={[]}
        stages={mockStages}
        authorId={mockProfile.id}
        workspaceId={mockProfile.workspace_id}
        activityLogs={[]}
      />
    )
  }

  const { createClient } = await import('@/lib/supabase/server')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('workspace_id, id')
    .eq('id', user.id)
    .single()

  const { data: contact } = await supabase
    .from('contacts')
    .select('*')
    .eq('id', id)
    .eq('workspace_id', profile!.workspace_id)
    .single()

  if (!contact) notFound()

  const [{ data: conversations }, { data: notes }, { data: stages }, { data: logs }] = await Promise.all([
    supabase
      .from('conversations')
      .select('*, channels(name, type), messages(content, created_at, role)')
      .eq('contact_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('notes')
      .select('*, users(full_name, email)')
      .eq('contact_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('pipeline_stages')
      .select('*')
      .eq('workspace_id', profile!.workspace_id)
      .order('order', { ascending: true }),
    supabase
      .from('activity_logs')
      .select('*')
      .eq('contact_id', id)
      .order('created_at', { ascending: false })
      .limit(30),
  ])

  const lastActivity = logs?.[0]?.created_at ?? contact.created_at

  return (
    <ContactPageContent
      contact={contact}
      conversations={(conversations ?? []) as Parameters<typeof ContactPageContent>[0]['conversations']}
      notes={(notes ?? []) as Parameters<typeof ContactPageContent>[0]['notes']}
      stages={(stages ?? []).map((s) => ({ ...s, type: s.type ?? null }))}
      authorId={profile!.id}
      workspaceId={profile!.workspace_id}
      activityLogs={logs ?? []}
      lastActivityAt={lastActivity}
    />
  )
}

type Contact = {
  id: string
  name: string
  phone: string | null
  instagram_username: string | null
  pipeline_stage_id: string | null
  created_at: string
  channel_origin: string | null
  deal_value?: number | null
  email?: string | null
  product?: string | null
}

function ContactPageContent({
  contact,
  conversations,
  notes,
  stages,
  authorId,
  workspaceId,
  activityLogs,
  lastActivityAt,
}: {
  contact: Contact
  conversations: Array<{ id: string; status: string; created_at: string; messages?: Array<{ content: string; created_at: string; role: string }> }>
  notes: Array<{ id: string; content: string; created_at: string; users: { full_name: string | null; email: string } | null }>
  stages: Array<{ id: string; name: string; order: number; color: string | null; created_at: string; workspace_id: string; type: string | null }>
  authorId: string
  workspaceId: string
  activityLogs: Array<{ id: string; type: string; description: string; created_at: string; user_id: string | null }>
  lastActivityAt?: string | null
}) {
  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50">
      <div
        className="flex items-center gap-4 px-6 h-14 sticky top-0 z-10 flex-shrink-0"
        style={{ background: 'linear-gradient(135deg, #2e1065 0%, #1e1b4b 100%)' }}
      >
        <Link href="/contacts" className="text-purple-200 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-lg font-semibold text-white">{contact.name}</h1>
      </div>

      <div className="flex flex-col lg:flex-row gap-5 p-5 max-w-5xl mx-auto w-full">
        {/* Left column */}
        <div className="lg:w-72 flex-shrink-0 space-y-4">
          {/* Contact card */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 text-center shadow-sm">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-2xl mx-auto mb-3 text-white"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #9333ea)' }}
            >
              {getInitials(contact.name)}
            </div>
            <h2 className="font-bold text-gray-900 text-lg">{contact.name}</h2>

            <div className="mt-3 space-y-1.5 text-left">
              {contact.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>📱</span> {contact.phone}
                </div>
              )}
              {contact.instagram_username && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>📸</span> @{contact.instagram_username}
                </div>
              )}
              {contact.email && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail className="w-4 h-4 text-gray-400" /> {contact.email}
                </div>
              )}
              {contact.product && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Package className="w-4 h-4 text-gray-400" /> {contact.product}
                </div>
              )}
            </div>

            <p className="text-xs text-gray-400 mt-3 border-t border-gray-100 pt-3">
              Contato desde {formatFullDate(contact.created_at)}
            </p>
          </div>

          <ContactStage
            contactId={contact.id}
            currentStageId={contact.pipeline_stage_id}
            stages={stages}
            currentDealValue={contact.deal_value}
          />
        </div>

        {/* Right column */}
        <div className="flex-1 space-y-5">
          {/* Conversations */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-purple-600" />
                Conversas ({conversations.length})
              </h3>
            </div>
            <div className="divide-y divide-gray-50">
              {conversations.length === 0 && (
                <p className="text-sm text-gray-400 px-5 py-4">Nenhuma conversa ainda.</p>
              )}
              {conversations.map((conv) => {
                const msgs = (conv.messages ?? []) as Array<{ content: string; created_at: string; role: string }>
                const lastMsg = msgs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]
                return (
                  <Link
                    key={conv.id}
                    href={`/conversations/${conv.id}`}
                    className="flex items-center justify-between px-5 py-3 hover:bg-purple-50/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-gray-700 truncate">{lastMsg?.content ?? '—'}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{formatFullDate(conv.created_at)}</p>
                    </div>
                    <span className={`ml-4 text-xs px-2 py-1 rounded-full font-medium flex-shrink-0
                      ${conv.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {conv.status === 'open' ? 'Aberta' : 'Fechada'}
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>

          <ContactNotes
            contactId={contact.id}
            workspaceId={workspaceId}
            authorId={authorId}
            initialNotes={notes}
          />

          <ActivityLog logs={activityLogs} lastActivityAt={lastActivityAt ?? null} />
        </div>
      </div>
    </div>
  )
}
