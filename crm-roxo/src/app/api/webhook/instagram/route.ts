import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

function getServiceSupabase() {
  return createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

// Meta webhook verification
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  if (mode === 'subscribe' && token === process.env.META_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 })
  }

  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const supabase = getServiceSupabase()

  /*
    Expected payload from n8n (normalized from Meta Messenger API):
    {
      pageId: string,            // Instagram page ID (maps to channel)
      senderId: string,          // Instagram user ID
      senderUsername?: string,
      content: string,
      messageId: string,
    }
  */

  const { pageId, senderId, senderUsername, content, messageId } = body

  if (!pageId || !senderId || !content) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  // Find channel by page ID stored in credentials
  const { data: channels } = await supabase
    .from('channels')
    .select('*')
    .eq('type', 'instagram')

  const channel = channels?.find((c) => {
    const creds = c.credentials as Record<string, unknown>
    return creds?.pageId === pageId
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
    .eq('external_id', senderId)
    .single()

  if (!contact) {
    const { data: newContact } = await supabase
      .from('contacts')
      .insert({
        workspace_id: workspaceId,
        name: senderUsername ? `@${senderUsername}` : senderId,
        instagram_username: senderUsername ?? null,
        channel_origin: 'instagram',
        external_id: senderId,
      })
      .select()
      .single()
    contact = newContact
  }

  if (!contact) {
    return NextResponse.json({ error: 'Failed to create contact' }, { status: 500 })
  }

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

  if (!conversation) {
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 })
  }

  // Avoid duplicate messages
  if (messageId) {
    const { data: existing } = await supabase
      .from('messages')
      .select('id')
      .eq('external_id', messageId)
      .single()

    if (existing) {
      return NextResponse.json({ ok: true, duplicate: true })
    }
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
