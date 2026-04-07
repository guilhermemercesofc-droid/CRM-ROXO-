'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { PipelineStage } from '@/types/database'

const SOURCES = [
  { value: '', label: 'Selecione a origem' },
  { value: 'store', label: '🏪 Porta de loja' },
  { value: 'whatsapp', label: '📱 WhatsApp' },
  { value: 'instagram', label: '📸 Instagram' },
  { value: 'referral', label: '🤝 Indicação' },
  { value: 'google', label: '🔍 Google' },
  { value: 'facebook', label: '📘 Facebook' },
  { value: 'manual', label: '✏️ Outro' },
]

export function NewContactModal({ stages }: { stages: PipelineStage[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '', phone: '', email: '', product: '',
    deal_value: '', pipeline_stage_id: '', source: '',
  })

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function close() {
    setOpen(false)
    setForm({ name: '', phone: '', email: '', product: '', deal_value: '', pipeline_stage_id: '', source: '' })
    setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const res = await fetch('/api/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error ?? 'Erro ao criar contato'); setLoading(false); return }
    close()
    setLoading(false)
    router.refresh()
  }

  const selectClass = "h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <UserPlus className="w-4 h-4" />
        Novo lead
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 z-10 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Novo Lead</h2>
                <p className="text-sm text-gray-500">Adicione um contato manualmente</p>
              </div>
              <button onClick={close} className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <Input id="name" label="Nome *" placeholder="João Silva" value={form.name} onChange={(e) => update('name', e.target.value)} required />
              <Input id="phone" label="WhatsApp / Telefone" placeholder="(11) 99999-0000" value={form.phone} onChange={(e) => update('phone', e.target.value)} />
              <Input id="email" type="email" label="Email (opcional)" placeholder="joao@email.com" value={form.email} onChange={(e) => update('email', e.target.value)} />
              <Input id="product" label="Produto / Serviço" placeholder="Ex: Reforma, Consultoria..." value={form.product} onChange={(e) => update('product', e.target.value)} />
              <Input id="deal_value" label="Valor (R$)" placeholder="0,00" inputMode="decimal" value={form.deal_value} onChange={(e) => update('deal_value', e.target.value)} />

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-700">Origem do lead</label>
                <select value={form.source} onChange={(e) => update('source', e.target.value)} className={selectClass}>
                  {SOURCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>

              {stages.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-gray-700">Etapa do Pipeline</label>
                  <select value={form.pipeline_stage_id} onChange={(e) => update('pipeline_stage_id', e.target.value)} className={selectClass}>
                    <option value="">Sem etapa</option>
                    {stages.filter((s) => s.type !== 'lost').map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>}

              <div className="flex gap-3 pt-1">
                <Button type="submit" className="flex-1" loading={loading}>Criar lead</Button>
                <Button type="button" variant="secondary" onClick={close}>Cancelar</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
