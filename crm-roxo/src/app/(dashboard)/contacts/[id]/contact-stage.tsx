'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Kanban } from 'lucide-react'
import type { PipelineStage } from '@/types/database'

const supabaseReady =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('http') &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.startsWith('your_')

export function ContactStage({
  contactId,
  currentStageId,
  stages,
  currentDealValue,
}: {
  contactId: string
  currentStageId: string | null
  stages: PipelineStage[]
  currentDealValue?: number | null
}) {
  const [stageId, setStageId] = useState(currentStageId)
  const [dealValue, setDealValue] = useState(currentDealValue?.toString() ?? '')
  const [savingDeal, setSavingDeal] = useState(false)

  async function updateStage(newStageId: string) {
    setStageId(newStageId)
    if (!supabaseReady) return
    const supabase = createClient()
    const stage = stages.find((s) => s.id === newStageId)
    await supabase.from('contacts').update({ pipeline_stage_id: newStageId || null }).eq('id', contactId)
    if (stage) {
      await fetch('/api/activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactId, type: 'stage_change', description: `Etapa alterada para "${stage.name}"` }),
      })
    }
  }

  async function saveDealValue() {
    if (!supabaseReady) return
    setSavingDeal(true)
    const supabase = createClient()
    const parsed = parseFloat(dealValue.replace(',', '.'))
    const value = isNaN(parsed) ? null : parsed
    await supabase.from('contacts').update({ deal_value: value }).eq('id', contactId)
    if (value !== null) {
      await fetch('/api/activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactId,
          type: 'deal_value',
          description: `Valor da negociação atualizado para ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}`,
        }),
      })
    }
    setSavingDeal(false)
  }

  const currentStage = stages.find((s) => s.id === stageId)

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <h3 className="font-semibold text-gray-900 flex items-center gap-2">
        <Kanban className="w-4 h-4 text-purple-600" />
        Pipeline
      </h3>

      <div>
        <label className="text-xs font-medium text-gray-500 mb-1 block">Etapa</label>
        <select
          value={stageId ?? ''}
          onChange={(e) => updateStage(e.target.value)}
          className="w-full text-sm border border-gray-300 rounded-xl px-3 py-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
        >
          <option value="">Sem estágio</option>
          {stages.map((stage) => (
            <option key={stage.id} value={stage.id}>
              {stage.name}
            </option>
          ))}
        </select>
        {currentStage && (
          <div
            className="mt-2 text-sm font-medium px-3 py-2 rounded-xl text-center"
            style={{ backgroundColor: `${currentStage.color}20`, color: currentStage.color ?? '#6B7280' }}
          >
            {currentStage.name}
          </div>
        )}
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 mb-1 block">Valor da negociação (R$)</label>
        <div className="flex gap-2">
          <input
            type="text"
            inputMode="decimal"
            placeholder="0,00"
            value={dealValue}
            onChange={(e) => setDealValue(e.target.value)}
            onBlur={saveDealValue}
            className="flex-1 text-sm border border-gray-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
          />
          <button
            onClick={saveDealValue}
            disabled={savingDeal}
            className="px-3 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #9333ea)' }}
          >
            {savingDeal ? '...' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  )
}
