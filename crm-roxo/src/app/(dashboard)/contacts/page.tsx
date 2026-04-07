import Link from 'next/link'
import { getInitials, formatDate } from '@/lib/utils'
import { isPreviewMode, mockContacts, mockStages } from '@/lib/preview'
import { NewContactModal } from './new-contact-modal'

export default async function ContactsPage() {
  let contacts: typeof mockContacts = mockContacts
  let stages = mockStages
  let workspaceId = ''

  if (!isPreviewMode) {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: profile } = await supabase
      .from('users')
      .select('workspace_id')
      .eq('id', user!.id)
      .single()

    workspaceId = profile!.workspace_id

    const [{ data: c }, { data: s }] = await Promise.all([
      supabase.from('contacts').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
      supabase.from('pipeline_stages').select('*').eq('workspace_id', workspaceId).order('order', { ascending: true }),
    ])

    contacts = (c ?? []) as typeof mockContacts
    stages = (s ?? []) as typeof mockStages
  }

  const stagesMap = Object.fromEntries(stages.map((s) => [s.id, s]))

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center justify-between px-6 h-14 flex-shrink-0"
        style={{ background: 'linear-gradient(135deg, #2e1065 0%, #1e1b4b 100%)' }}
      >
        <h1 className="text-lg font-semibold text-white">Contatos</h1>
        <div className="flex items-center gap-3">
          <span className="text-purple-200/70 text-sm">{contacts.length} contatos</span>
          <NewContactModal stages={stages} />
        </div>
      </div>

      {contacts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)' }}
          >
            <span className="text-2xl">👤</span>
          </div>
          <p className="text-gray-900 font-semibold">Nenhum contato ainda</p>
          <p className="text-sm text-gray-500 mt-1">Crie manualmente ou aguarde mensagens chegarem</p>
          <div className="mt-4">
            <NewContactModal stages={stages} />
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto bg-white">
          <table className="w-full">
            <thead className="border-b border-gray-100 bg-gray-50 sticky top-0">
              <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-6 py-3">Nome</th>
                <th className="px-6 py-3">Contato</th>
                <th className="px-6 py-3">Produto</th>
                <th className="px-6 py-3">Valor</th>
                <th className="px-6 py-3">Etapa</th>
                <th className="px-6 py-3">Criado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {contacts.map((contact) => {
                const c = contact as typeof contact & { email?: string | null; product?: string | null; deal_value?: number | null }
                return (
                  <tr key={contact.id} className="hover:bg-purple-50/30 transition-colors">
                    <td className="px-6 py-3">
                      <Link href={`/contacts/${contact.id}`} className="flex items-center gap-3 hover:text-purple-600">
                        <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-semibold text-xs flex-shrink-0">
                          {getInitials(contact.name)}
                        </div>
                        <span className="font-medium text-gray-900">{contact.name}</span>
                      </Link>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-500">
                      {contact.phone ?? contact.instagram_username ?? (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-600">
                      {c.product ?? <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-6 py-3">
                      {c.deal_value ? (
                        <span className="text-sm font-semibold text-purple-700">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(c.deal_value)}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      {contact.pipeline_stage_id && stagesMap[contact.pipeline_stage_id] ? (
                        <span
                          className="text-xs px-2 py-1 rounded-full font-medium"
                          style={{
                            backgroundColor: `${stagesMap[contact.pipeline_stage_id].color}20`,
                            color: stagesMap[contact.pipeline_stage_id].color ?? '#6B7280',
                          }}
                        >
                          {stagesMap[contact.pipeline_stage_id].name}
                        </span>
                      ) : (
                        <span className="text-gray-300 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-400">
                      {formatDate(contact.created_at)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
