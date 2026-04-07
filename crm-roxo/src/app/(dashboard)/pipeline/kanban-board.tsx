'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { getInitials } from '@/lib/utils'
import type { PipelineStage, Contact } from '@/types/database'

export function KanbanBoard({
  initialStages,
  initialContacts,
}: {
  initialStages: PipelineStage[]
  initialContacts: Contact[]
  workspaceId?: string
}) {
  const [contacts, setContacts] = useState<Contact[]>(initialContacts)
  const [dragging, setDragging] = useState<string | null>(null)

  function getContactsForStage(stageId: string | null) {
    return contacts.filter((c) => c.pipeline_stage_id === stageId)
  }

  function onDragStart(contactId: string) {
    setDragging(contactId)
  }

  async function onDrop(stageId: string) {
    if (!dragging) return

    setContacts((prev) =>
      prev.map((c) => (c.id === dragging ? { ...c, pipeline_stage_id: stageId } : c))
    )
    setDragging(null)

    const supabase = createClient()
    await supabase
      .from('contacts')
      .update({ pipeline_stage_id: stageId })
      .eq('id', dragging)
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault()
  }

  const unassigned = getContactsForStage(null)

  return (
    <div className="flex-1 overflow-x-auto p-6">
      <div className="flex gap-4 h-full min-h-0" style={{ minWidth: `${(initialStages.length + 1) * 280}px` }}>
        {/* Unassigned column */}
        <div
          className="flex flex-col w-64 flex-shrink-0"
          onDrop={() => onDrop('')}
          onDragOver={onDragOver}
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-gray-300" />
            <h3 className="font-semibold text-gray-700 text-sm">Sem estágio</h3>
            <span className="ml-auto text-xs text-gray-400 bg-gray-100 rounded-full px-2 py-0.5">
              {unassigned.length}
            </span>
          </div>
          <div className="flex-1 bg-gray-100 rounded-xl p-3 space-y-2 overflow-y-auto min-h-32">
            {unassigned.map((contact) => (
              <KanbanCard
                key={contact.id}
                contact={contact}
                onDragStart={onDragStart}
              />
            ))}
          </div>
        </div>

        {/* Stage columns */}
        {initialStages.map((stage) => {
          const stageContacts = getContactsForStage(stage.id)
          return (
            <div
              key={stage.id}
              className="flex flex-col w-64 flex-shrink-0"
              onDrop={() => onDrop(stage.id)}
              onDragOver={onDragOver}
            >
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: stage.color ?? '#6B7280' }}
                />
                <h3 className="font-semibold text-gray-700 text-sm truncate">{stage.name}</h3>
                <span className="ml-auto text-xs text-gray-400 bg-gray-100 rounded-full px-2 py-0.5 flex-shrink-0">
                  {stageContacts.length}
                </span>
              </div>
              <div
                className="flex-1 rounded-xl p-3 space-y-2 overflow-y-auto min-h-32"
                style={{ backgroundColor: stage.color ? `${stage.color}15` : '#f3f4f6' }}
              >
                {stageContacts.map((contact) => (
                  <KanbanCard
                    key={contact.id}
                    contact={contact}
                    onDragStart={onDragStart}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function KanbanCard({
  contact,
  onDragStart,
}: {
  contact: Contact
  onDragStart: (id: string) => void
}) {
  const dealValue = (contact as Contact & { deal_value?: number | null }).deal_value

  return (
    <Link href={`/contacts/${contact.id}`}>
      <div
        draggable
        onDragStart={() => onDragStart(contact.id)}
        className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 cursor-grab active:cursor-grabbing hover:shadow-md hover:border-purple-200 transition-all"
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-semibold text-xs flex-shrink-0">
            {getInitials(contact.name)}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 text-sm truncate">{contact.name}</p>
            <p className="text-xs text-gray-400 truncate">
              {contact.phone ?? contact.instagram_username ?? ''}
            </p>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className={`text-xs px-1.5 py-0.5 rounded-md font-medium
            ${contact.channel_origin === 'whatsapp' ? 'bg-green-100 text-green-700' : 'bg-pink-100 text-pink-700'}`}>
            {contact.channel_origin === 'whatsapp' ? '📱' : '📸'}
          </span>
          {dealValue != null && dealValue > 0 && (
            <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(dealValue)}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
