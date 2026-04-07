'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Channel } from '@/types/database'
import { Plug, Plus, Trash2, RefreshCw } from 'lucide-react'

export function ChannelsView({
  initialChannels,
  workspaceId,
}: {
  initialChannels: Channel[]
  workspaceId: string
}) {
  const [channels, setChannels] = useState<Channel[]>(initialChannels)
  const [showAddWhatsApp, setShowAddWhatsApp] = useState(false)
  const [instanceName, setInstanceName] = useState('')
  const [adding, setAdding] = useState(false)
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [qrLoading, setQrLoading] = useState(false)
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null)

  async function addWhatsApp() {
    if (!instanceName.trim()) return
    setAdding(true)

    const supabase = createClient()
    const { data } = await supabase
      .from('channels')
      .insert({
        workspace_id: workspaceId,
        type: 'whatsapp',
        name: instanceName.trim(),
        credentials: { instanceName: instanceName.trim() },
        status: 'connecting',
      })
      .select()
      .single()

    if (data) {
      setChannels((prev) => [data, ...prev])
      setShowAddWhatsApp(false)
      setInstanceName('')
      // Fetch QR Code
      await fetchQrCode(data.id, instanceName.trim())
      setActiveChannelId(data.id)
    }
    setAdding(false)
  }

  async function fetchQrCode(channelId: string, instance: string) {
    setQrLoading(true)
    setActiveChannelId(channelId)
    try {
      const res = await fetch('/api/channels/whatsapp/qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instanceName: instance, channelId }),
      })
      const data = await res.json()
      setQrCode(data.qrCode ?? null)
    } catch {
      setQrCode(null)
    }
    setQrLoading(false)
  }

  async function deleteChannel(id: string) {
    if (!confirm('Tem certeza que deseja remover este canal?')) return
    const supabase = createClient()
    await supabase.from('channels').delete().eq('id', id)
    setChannels((prev) => prev.filter((c) => c.id !== id))
    if (activeChannelId === id) {
      setActiveChannelId(null)
      setQrCode(null)
    }
  }

  const activeChannel = channels.find((c) => c.id === activeChannelId)

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-3xl">
      {/* WhatsApp section */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <span className="text-xl">📱</span>
            </div>
            <div>
              <h2 className="font-semibold text-gray-900">WhatsApp</h2>
              <p className="text-xs text-gray-500">via Evolution API</p>
            </div>
          </div>
          <Button size="sm" onClick={() => setShowAddWhatsApp(true)}>
            <Plus className="w-4 h-4" />
            Adicionar
          </Button>
        </div>

        {showAddWhatsApp && (
          <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
            <div className="flex gap-3">
              <Input
                placeholder="Nome da instância (ex: minha-empresa)"
                value={instanceName}
                onChange={(e) => setInstanceName(e.target.value)}
                className="flex-1"
              />
              <Button onClick={addWhatsApp} loading={adding} disabled={!instanceName.trim()}>
                Criar
              </Button>
              <Button variant="ghost" onClick={() => setShowAddWhatsApp(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        )}

        <div className="divide-y divide-gray-50">
          {channels.filter((c) => c.type === 'whatsapp').length === 0 && (
            <p className="text-sm text-gray-500 px-5 py-4">Nenhum canal WhatsApp conectado.</p>
          )}
          {channels.filter((c) => c.type === 'whatsapp').map((channel) => {
            const creds = channel.credentials as Record<string, string>
            return (
              <div key={channel.id} className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-2.5 h-2.5 rounded-full ${
                        channel.status === 'active'
                          ? 'bg-green-500'
                          : channel.status === 'connecting'
                          ? 'bg-yellow-500'
                          : 'bg-gray-300'
                      }`}
                    />
                    <div>
                      <p className="font-medium text-gray-900">{channel.name}</p>
                      <p className="text-xs text-gray-500">Instância: {creds.instanceName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => fetchQrCode(channel.id, creds.instanceName)}
                    >
                      <RefreshCw className="w-4 h-4" />
                      QR Code
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteChannel(channel.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>

                {/* QR Code */}
                {activeChannelId === channel.id && (
                  <div className="mt-4 flex flex-col items-center gap-3 p-4 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                    {qrLoading ? (
                      <div className="flex items-center gap-2 text-gray-500">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span className="text-sm">Gerando QR Code...</span>
                      </div>
                    ) : qrCode ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={qrCode} alt="QR Code WhatsApp" className="w-48 h-48" />
                        <p className="text-xs text-gray-500 text-center">
                          Escaneie com o WhatsApp para conectar
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-red-500">Erro ao gerar QR Code. Verifique a Evolution API.</p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Instagram section */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-pink-100 flex items-center justify-center">
              <span className="text-xl">📸</span>
            </div>
            <div>
              <h2 className="font-semibold text-gray-900">Instagram Direct</h2>
              <p className="text-xs text-gray-500">via Meta Messenger API</p>
            </div>
          </div>
          <Button size="sm" onClick={() => window.location.href = '/api/channels/instagram/oauth'}>
            <Plus className="w-4 h-4" />
            Conectar
          </Button>
        </div>
        <div className="divide-y divide-gray-50">
          {channels.filter((c) => c.type === 'instagram').length === 0 && (
            <p className="text-sm text-gray-500 px-5 py-4">Nenhum canal Instagram conectado.</p>
          )}
          {channels.filter((c) => c.type === 'instagram').map((channel) => (
            <div key={channel.id} className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-2.5 h-2.5 rounded-full ${
                    channel.status === 'active' ? 'bg-green-500' : 'bg-gray-300'
                  }`}
                />
                <p className="font-medium text-gray-900">{channel.name}</p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => deleteChannel(channel.id)}
              >
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
