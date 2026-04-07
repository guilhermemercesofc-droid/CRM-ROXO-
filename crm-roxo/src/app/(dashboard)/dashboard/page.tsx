import { isPreviewMode, mockContacts, mockConversations, mockStages } from '@/lib/preview'
import { TrendingUp, Users, MessageSquare, DollarSign, Zap, TrendingDown, ShoppingBag } from 'lucide-react'

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

const SOURCE_LABELS: Record<string, string> = {
  store: '🏪 Porta de loja',
  whatsapp: '📱 WhatsApp',
  instagram: '📸 Instagram',
  referral: '🤝 Indicação',
  google: '🔍 Google',
  facebook: '📘 Facebook',
  manual: '✏️ Outro',
}

export default async function DashboardPage() {
  if (isPreviewMode) {
    const stages = mockStages as (typeof mockStages[0] & { type?: string | null })[]
    const wonStageIds = new Set(stages.filter((s) => s.type === 'won').map((s) => s.id))
    const lostStageIds = new Set(stages.filter((s) => s.type === 'lost').map((s) => s.id))
    const contacts = mockContacts as (typeof mockContacts[0] & { source?: string | null })[]

    const totalLeads = contacts.length
    const whatsappLeads = contacts.filter((c) => c.channel_origin === 'whatsapp' || c.source === 'whatsapp').length
    const instagramLeads = contacts.filter((c) => c.channel_origin === 'instagram' || c.source === 'instagram').length
    const storeLeads = contacts.filter((c) => c.source === 'store').length
    const openConversations = mockConversations.length
    const wonRevenue = contacts.filter((c) => c.pipeline_stage_id && wonStageIds.has(c.pipeline_stage_id)).reduce((s, c) => s + (c.deal_value ?? 0), 0)
    const lostRevenue = contacts.filter((c) => c.pipeline_stage_id && lostStageIds.has(c.pipeline_stage_id)).reduce((s, c) => s + (c.deal_value ?? 0), 0)
    const openRevenue = contacts.filter((c) => !wonStageIds.has(c.pipeline_stage_id ?? '') && !lostStageIds.has(c.pipeline_stage_id ?? '')).reduce((s, c) => s + (c.deal_value ?? 0), 0)

    const stageStats = stages.map((s) => ({
      ...s,
      count: contacts.filter((c) => c.pipeline_stage_id === s.id).length,
      revenue: contacts.filter((c) => c.pipeline_stage_id === s.id).reduce((sum, c) => sum + (c.deal_value ?? 0), 0),
    }))

    const sourceStats = Object.entries(
      contacts.reduce((acc, c) => {
        const src = c.source ?? c.channel_origin ?? 'manual'
        acc[src] = (acc[src] ?? 0) + 1
        return acc
      }, {} as Record<string, number>)
    ).sort((a, b) => b[1] - a[1])

    return <DashboardView {...{ totalLeads, whatsappLeads, instagramLeads, storeLeads, openConversations, wonRevenue, lostRevenue, openRevenue, stageStats, sourceStats }} />
  }

  const { createClient } = await import('@/lib/supabase/server')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('users').select('workspace_id').eq('id', user!.id).single()
  const workspaceId = profile!.workspace_id

  const [{ data: contacts }, { data: conversations }, { data: stages }] = await Promise.all([
    supabase.from('contacts').select('*').eq('workspace_id', workspaceId),
    supabase.from('conversations').select('id').eq('workspace_id', workspaceId).eq('status', 'open'),
    supabase.from('pipeline_stages').select('*').eq('workspace_id', workspaceId).order('order', { ascending: true }),
  ])

  const allContacts = contacts ?? []
  const allStages = stages ?? []

  const wonStageIds = new Set(allStages.filter((s) => s.type === 'won').map((s) => s.id))
  const lostStageIds = new Set(allStages.filter((s) => s.type === 'lost').map((s) => s.id))

  const totalLeads = allContacts.length
  const whatsappLeads = allContacts.filter((c) => c.channel_origin === 'whatsapp' || (c as { source?: string | null }).source === 'whatsapp').length
  const instagramLeads = allContacts.filter((c) => c.channel_origin === 'instagram' || (c as { source?: string | null }).source === 'instagram').length
  const storeLeads = allContacts.filter((c) => (c as { source?: string | null }).source === 'store').length
  const openConversations = conversations?.length ?? 0

  const wonRevenue = allContacts.filter((c) => c.pipeline_stage_id && wonStageIds.has(c.pipeline_stage_id)).reduce((s, c) => s + (c.deal_value ?? 0), 0)
  const lostRevenue = allContacts.filter((c) => c.pipeline_stage_id && lostStageIds.has(c.pipeline_stage_id)).reduce((s, c) => s + (c.deal_value ?? 0), 0)
  const openRevenue = allContacts.filter((c) => !wonStageIds.has(c.pipeline_stage_id ?? '') && !lostStageIds.has(c.pipeline_stage_id ?? '')).reduce((s, c) => s + (c.deal_value ?? 0), 0)

  const stageStats = allStages.map((s) => ({
    ...s,
    count: allContacts.filter((c) => c.pipeline_stage_id === s.id).length,
    revenue: allContacts.filter((c) => c.pipeline_stage_id === s.id).reduce((sum, c) => sum + (c.deal_value ?? 0), 0),
  }))

  const sourceStats = Object.entries(
    allContacts.reduce((acc, c) => {
      const src = (c as { source?: string | null }).source ?? c.channel_origin ?? 'manual'
      acc[src] = (acc[src] ?? 0) + 1
      return acc
    }, {} as Record<string, number>)
  ).sort((a, b) => b[1] - a[1])

  return <DashboardView {...{ totalLeads, whatsappLeads, instagramLeads, storeLeads, openConversations, wonRevenue, lostRevenue, openRevenue, stageStats, sourceStats }} />
}

function DashboardView({
  totalLeads, whatsappLeads, instagramLeads, storeLeads,
  openConversations, wonRevenue, lostRevenue, openRevenue,
  stageStats, sourceStats,
}: {
  totalLeads: number
  whatsappLeads: number
  instagramLeads: number
  storeLeads: number
  openConversations: number
  wonRevenue: number
  lostRevenue: number
  openRevenue: number
  stageStats: { id: string; name: string; color: string | null; type?: string | null; count: number; revenue: number }[]
  sourceStats: [string, number][]
}) {
  return (
    <div className="flex flex-col h-full overflow-y-auto bg-gray-50">
      <div className="px-8 py-6 flex-shrink-0" style={{ background: 'linear-gradient(135deg, #2e1065 0%, #1e1b4b 100%)' }}>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-purple-200/70 text-sm mt-1">Visão geral do seu negócio</p>
      </div>

      <div className="p-6 space-y-6">
        {/* Revenue cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-green-100">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-sm font-medium text-gray-500">Faturamento</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(wonRevenue)}</p>
            <p className="text-xs text-gray-400 mt-1">Vendas fechadas</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-purple-100">
                <ShoppingBag className="w-5 h-5 text-purple-600" />
              </div>
              <p className="text-sm font-medium text-gray-500">Em aberto</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(openRevenue)}</p>
            <p className="text-xs text-gray-400 mt-1">Negociações ativas</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-red-100">
                <TrendingDown className="w-5 h-5 text-red-500" />
              </div>
              <p className="text-sm font-medium text-gray-500">Perdido</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(lostRevenue)}</p>
            <p className="text-xs text-gray-400 mt-1">Vendas perdidas</p>
          </div>
        </div>

        {/* Metrics row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total de Leads', value: totalLeads, icon: Users, color: '#7c3aed', bg: '#ede9fe' },
            { label: 'Conversas Abertas', value: openConversations, icon: MessageSquare, color: '#2563eb', bg: '#dbeafe' },
            { label: 'Ticket Médio', value: totalLeads > 0 ? (wonRevenue + openRevenue) / totalLeads : 0, icon: TrendingUp, color: '#d97706', bg: '#fef3c7', currency: true },
            { label: 'Taxa de Conversão', value: totalLeads > 0 ? Math.round((stageStats.find((s) => s.type === 'won')?.count ?? 0) / totalLeads * 100) : 0, icon: Zap, color: '#16a34a', bg: '#dcfce7', suffix: '%' },
          ].map((m) => {
            const Icon = m.icon
            return (
              <div key={m.label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ backgroundColor: m.bg }}>
                  <Icon className="w-4 h-4" style={{ color: m.color }} />
                </div>
                <p className="text-xl font-bold text-gray-900">
                  {m.currency ? formatCurrency(m.value) : `${m.value}${m.suffix ?? ''}`}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">{m.label}</p>
              </div>
            )
          })}
        </div>

        {/* Pipeline + Sources */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pipeline stages */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="font-semibold text-gray-900 mb-4">Pipeline por Etapa</h2>
            <div className="space-y-3">
              {stageStats.map((stage) => (
                <div key={stage.id}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="flex items-center gap-2 text-gray-700">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: stage.color ?? '#6B7280' }} />
                      {stage.name}
                      {stage.type === 'won' && <span className="text-xs bg-green-100 text-green-700 px-1.5 rounded-full">✓ Fechado</span>}
                      {stage.type === 'lost' && <span className="text-xs bg-red-100 text-red-600 px-1.5 rounded-full">✗ Perdido</span>}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="text-gray-400 text-xs">{stage.count} leads</span>
                      {stage.revenue > 0 && <span className="font-semibold text-gray-900 text-xs">{formatCurrency(stage.revenue)}</span>}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-2 rounded-full transition-all" style={{
                      width: totalLeads > 0 ? `${(stage.count / totalLeads) * 100}%` : '0%',
                      backgroundColor: stage.color ?? '#6B7280',
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Source breakdown */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="font-semibold text-gray-900 mb-4">Origem dos Leads</h2>
            {sourceStats.length === 0 ? (
              <p className="text-sm text-gray-400">Nenhum dado ainda.</p>
            ) : (
              <div className="space-y-3">
                {[
                  { key: 'store', label: '🏪 Porta de loja', color: '#7c3aed' },
                  { key: 'whatsapp', label: '📱 WhatsApp', color: '#16a34a' },
                  { key: 'instagram', label: '📸 Instagram', color: '#db2777' },
                  { key: 'referral', label: '🤝 Indicação', color: '#2563eb' },
                  { key: 'google', label: '🔍 Google', color: '#d97706' },
                  { key: 'facebook', label: '📘 Facebook', color: '#1d4ed8' },
                  { key: 'manual', label: '✏️ Outro', color: '#6b7280' },
                ].map(({ key, label, color }) => {
                  const count = sourceStats.find(([k]) => k === key)?.[1] ?? 0
                  if (count === 0) return null
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-gray-700">{SOURCE_LABELS[key] ?? label}</span>
                        <span className="font-semibold text-gray-900">{count}</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-2 rounded-full" style={{
                          width: totalLeads > 0 ? `${(count / totalLeads) * 100}%` : '0%',
                          backgroundColor: color,
                        }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
