import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

function getServiceSupabase() {
  return createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const supabase = getServiceSupabase()

  const eventRaw: string = body?.event ?? ''
  console.log('WEBHOOK EVENT:', eventRaw, '| INSTANCE:', body?.instance)
  const event = eventRaw.toLowerCase().replace(/\./g, '_')
  const instanceName = body?.instance
  const data = body?.data

  // Handle QR code update — store in channel credentials for frontend polling
  // Evolution API v2 sends: "qrcode.updated" or "QRCODE_UPDATED"
  if (event === 'qrcode_updated') {
    const qrBase64 = data?.qrcode?.base64 ?? null
    if (qrBase64 && instanceName) {
      const { data: channels } = await supabase
        .from('channels')
        .select('id, credentials')
        .eq('type', 'whatsapp')

      const channel = channels?.find((c) => {
        const creds = c.credentials as Record<string, unknown>
        return creds?.instanceName === instanceName
      })

      if (channel) {
        const creds = channel.credentials as Record<string, unknown>
        await supabase
          .from('channels')
          .update({ credentials: { ...creds, qrCode: qrBase64, qrUpdatedAt: new Date().toISOString() } })
          .eq('id', channel.id)
      }
    }
    return NextResponse.json({ ok: true })
  }

  // Handle connection update
  if (event === 'connection_update') {
    const state = data?.state
    if (instanceName && state) {
      const { data: channels } = await supabase
        .from('channels')
        .select('id, credentials')
        .eq('type', 'whatsapp')

      const channel = channels?.find((c) => {
        const creds = c.credentials as Record<string, unknown>
        return creds?.instanceName === instanceName
      })

      if (channel) {
        const creds = channel.credentials as Record<string, unknown>
        await supabase
          .from('channels')
          .update({ credentials: { ...creds, connectionState: state }, status: state === 'open' ? 'active' : 'inactive' })
          .eq('id', channel.id)
      }
    }
    return NextResponse.json({ ok: true })
  }

  // Handle incoming message
  if (event === 'messages_upsert') {
    const key = data?.key
    const fromMe = key?.fromMe
    if (fromMe) return NextResponse.json({ ok: true }) // ignore outgoing messages

    const remoteJid: string = key?.remoteJid ?? ''
    const from = remoteJid.replace('@s.whatsapp.net', '').replace('@c.us', '')
    const fromName = data?.pushName || from
    const messageId = key?.id ?? null

    const content =
      data?.message?.conversation ??
      data?.message?.extendedTextMessage?.text ??
      data?.message?.imageMessage?.caption ??
      data?.message?.videoMessage?.caption ??
      '[mídia]'

    if (!from || !instanceName) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
    }

    // Find channel by instance name
    const { data: channels } = await supabase
      .from('channels')
      .select('*')
      .eq('type', 'whatsapp')

    const channel = channels?.find((c) => {
      const creds = c.credentials as Record<string, unknown>
      return creds?.instanceName === instanceName
    })

    if (!channel) {
      return NextResponse.json({ error: 'Channel not found' }, { status: 404 })
    }

    const workspaceId = channel.workspace_id

    // Find or create contact
    let { data: contact } = await supabase
      .from('contacts')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('phone', from)
      .single()

    if (!contact) {
      const { data: newContact } = await supabase
        .from('contacts')
        .insert({
          workspace_id: workspaceId,
          name: fromName || from,
          phone: from,
          channel_origin: 'whatsapp',
          external_id: from,
        })
        .select()
        .single()
      contact = newContact
    }

    if (!contact) return NextResponse.json({ error: 'Failed to create contact' }, { status: 500 })

    // Find or create open conversation
    let { data: conversation } = await supabase
      .from('conversations')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('contact_id', contact.id)
      .eq('channel_id', channel.id)
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (!conversation) {
      const { data: newConv } = await supabase
        .from('conversations')
        .insert({
          workspace_id: workspaceId,
          contact_id: contact.id,
          channel_id: channel.id,
          status: 'open',
          last_message_at: new Date().toISOString(),
        })
        .select()
        .single()
      conversation = newConv
    }

    if (!conversation) return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 })

    // Avoid duplicate messages
    if (messageId) {
      const { data: existing } = await supabase
        .from('messages')
        .select('id')
        .eq('external_id', messageId)
        .single()
      if (existing) return NextResponse.json({ ok: true, duplicate: true })
    }

    // Save message
    await supabase.from('messages').insert({
      conversation_id: conversation.id,
      role: 'user',
      content,
      external_id: messageId ?? null,
    })

    await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', conversation.id)

    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ ok: true })
}
