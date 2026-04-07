'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const supabaseReady =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('http') &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.startsWith('your_')
import { formatFullDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { StickyNote } from 'lucide-react'

type Note = {
  id: string
  content: string
  created_at: string
  users: { full_name: string | null; email: string } | null
}

export function ContactNotes({
  contactId,
  workspaceId,
  authorId,
  initialNotes,
}: {
  contactId: string
  workspaceId: string
  authorId: string
  initialNotes: Note[]
}) {
  const [notes, setNotes] = useState<Note[]>(initialNotes)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)

  async function addNote(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    setSaving(true)

    const content = text.trim()

    if (!supabaseReady) {
      setNotes([{ id: `preview-${Date.now()}`, content, created_at: new Date().toISOString(), users: null }, ...notes])
      setText('')
      setSaving(false)
      return
    }

    const supabase = createClient()
    const { data } = await supabase
      .from('notes')
      .insert({ contact_id: contactId, workspace_id: workspaceId, author_id: authorId, content })
      .select('*, users(full_name, email)')
      .single()

    if (data) {
      setNotes([data as Note, ...notes])
      setText('')
    }
    setSaving(false)
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
        <StickyNote className="w-4 h-4 text-purple-600" />
        <h3 className="font-semibold text-gray-900">Notas internas ({notes.length})</h3>
      </div>

      <div className="p-5">
        <form onSubmit={addNote} className="flex gap-2 mb-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Adicionar nota interna..."
            rows={2}
            className="flex-1 resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
          />
          <Button type="submit" size="sm" loading={saving} disabled={!text.trim()}>
            Salvar
          </Button>
        </form>

        {notes.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhuma nota ainda.</p>
        ) : (
          <div className="space-y-3">
            {notes.map((note) => (
              <div key={note.id} className="bg-yellow-50 rounded-lg px-4 py-3 border border-yellow-100">
                <p className="text-sm text-gray-800 whitespace-pre-wrap">{note.content}</p>
                <p className="text-xs text-gray-400 mt-2">
                  {note.users?.full_name ?? note.users?.email ?? 'Agente'} · {formatFullDate(note.created_at)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
