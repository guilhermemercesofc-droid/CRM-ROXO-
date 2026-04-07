'use client'

import { formatFullDate } from '@/lib/utils'
import { Clock, Kanban, FileText, DollarSign, UserPlus, AlertCircle } from 'lucide-react'

type ActivityLog = {
  id: string
  type: string
  description: string
  created_at: string
  user_id: string | null
}

const typeConfig: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  created: { icon: UserPlus, color: '#7c3aed', bg: '#ede9fe' },
  stage_change: { icon: Kanban, color: '#2563eb', bg: '#dbeafe' },
  note: { icon: FileText, color: '#d97706', bg: '#fef3c7' },
  deal_value: { icon: DollarSign, color: '#16a34a', bg: '#dcfce7' },
  default: { icon: Clock, color: '#6b7280', bg: '#f3f4f6' },
}

function daysSince(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  return Math.floor(diff / 86400000)
}

export function ActivityLog({
  logs,
  lastActivityAt,
}: {
  logs: ActivityLog[]
  lastActivityAt: string | null
}) {
  const staleDays = lastActivityAt ? daysSince(lastActivityAt) : null
  const isStale = staleDays !== null && staleDays >= 3

  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-purple-600" />
          Histórico
        </h3>
        {isStale && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
            <AlertCircle className="w-3.5 h-3.5" />
            Parado há {staleDays}d
          </span>
        )}
      </div>

      {logs.length === 0 ? (
        <p className="text-sm text-gray-400 px-5 py-4">Nenhuma atividade registrada.</p>
      ) : (
        <div className="divide-y divide-gray-50">
          {logs.map((log) => {
            const cfg = typeConfig[log.type] ?? typeConfig.default
            const Icon = cfg.icon
            return (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: cfg.bg }}
                >
                  <Icon className="w-3.5 h-3.5" style={{ color: cfg.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800">{log.description}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatFullDate(log.created_at)}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
