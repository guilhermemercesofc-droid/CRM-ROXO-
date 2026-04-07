'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, GripVertical, Check, X } from 'lucide-react'
import type { PipelineStage } from '@/types/database'

const COLORS = ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#06B6D4', '#84CC16']

const TYPE_OPTIONS = [
  { value: '', label: 'Normal' },
  { value: 'won', label: '✅ Venda Feita' },
  { value: 'lost', label: '❌ Venda Perdida' },
]

export function StageManager({ initialStages, workspaceId }: { initialStages: PipelineStage[]; workspaceId: string }) {
  const [stages, setStages] = useState<PipelineStage[]>(initialStages)
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(COLORS[0])
  const [newType, setNewType] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  const supabase = createClient()

  async function addStage() {
    if (!newName.trim()) return
    const { data } = await supabase
      .from('pipeline_stages')
      .insert({ workspace_id: workspaceId, name: newName.trim(), order: stages.length + 1, color: newColor, type: newType || null })
      .select()
      .single()
    if (data) {
      setStages((prev) => [...prev, data])
      setNewName('')
      setNewType('')
      setAdding(false)
    }
  }

  async function deleteStage(id: string) {
    if (!confirm('Remover esta etapa? Os leads não serão deletados.')) return
    await supabase.from('pipeline_stages').delete().eq('id', id)
    setStages((prev) => prev.filter((s) => s.id !== id))
  }

  async function saveEdit(id: string) {
    if (!editName.trim()) return
    await supabase.from('pipeline_stages').update({ name: editName.trim() }).eq('id', id)
    setStages((prev) => prev.map((s) => (s.id === id ? { ...s, name: editName } : s)))
    setEditingId(null)
  }

  const selectClass = "text-xs border border-gray-200 rounded-lg px-2 py-1 text-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-400 bg-white"

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-900">Etapas</h2>
        <Button size="sm" onClick={() => setAdding(true)}>
          <Plus className="w-4 h-4" />
          Nova
        </Button>
      </div>

      <div className="space-y-2">
        {stages.map((stage) => {
          const stageType = (stage as PipelineStage & { type?: string | null }).type
          return (
            <div key={stage.id} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-100 bg-gray-50 group">
              <GripVertical className="w-4 h-4 text-gray-300 flex-shrink-0" />
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: stage.color ?? '#6B7280' }} />

              {editingId === stage.id ? (
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(stage.id); if (e.key === 'Escape') setEditingId(null) }}
                  className="flex-1 text-sm border border-purple-300 rounded-lg px-2 py-1 focus:outline-none"
                />
              ) : (
                <span className="flex-1 text-sm text-gray-800 cursor-pointer hover:text-purple-600 truncate" onDoubleClick={() => { setEditingId(stage.id); setEditName(stage.name) }}>
                  {stage.name}
                </span>
              )}

              {stageType === 'won' && <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full flex-shrink-0">✅</span>}
              {stageType === 'lost' && <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full flex-shrink-0">❌</span>}

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {editingId === stage.id ? (
                  <>
                    <button onClick={() => saveEdit(stage.id)} className="p-1 text-green-600 hover:bg-green-50 rounded"><Check className="w-4 h-4" /></button>
                    <button onClick={() => setEditingId(null)} className="p-1 text-gray-400 hover:bg-gray-100 rounded"><X className="w-4 h-4" /></button>
                  </>
                ) : (
                  <button onClick={() => deleteStage(stage.id)} className="p-1 text-red-400 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {adding && (
        <div className="mt-3 p-4 border border-purple-200 bg-purple-50 rounded-xl space-y-3">
          <input
            autoFocus
            placeholder="Nome da etapa"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addStage() }}
            className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 bg-white"
          />
          <div className="flex gap-2 flex-wrap">
            {COLORS.map((c) => (
              <button key={c} onClick={() => setNewColor(c)} className="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
                style={{ backgroundColor: c, borderColor: newColor === c ? '#1e1b4b' : 'transparent' }} />
            ))}
          </div>
          <select value={newType} onChange={(e) => setNewType(e.target.value)} className={`w-full ${selectClass} h-9 px-3`}>
            {TYPE_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <div className="flex gap-2">
            <Button size="sm" onClick={addStage} disabled={!newName.trim()}>Adicionar</Button>
            <Button size="sm" variant="ghost" onClick={() => { setAdding(false); setNewName('') }}>Cancelar</Button>
          </div>
        </div>
      )}

      <p className="text-xs text-gray-400 mt-3">Clique duplo no nome para editar</p>
    </div>
  )
}
