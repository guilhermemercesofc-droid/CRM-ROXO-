import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { conversationId, content, agentName } = await request.json()

  if (!conversationId || !content) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  // Fetch conversation + channel info
  const { data: conversation } = await supabase
    .from('conversations')
    .select('*, contacts(*), channels(*)')
    .eq('id', conversationId)
    .single()

  if (!conversation) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
  }

  // Save message to DB
  const { data: message, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      role: 'agent',
      content,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Update conversation last_message_at
  await supabase
    .from('conversations')
    .update({ last_message_at: new Date().toISOString() })
    .eq('id', conversationId)

  // Send via n8n (which routes to the correct channel)
  const channelType = conversation.channels?.type
  const contact = conversation.contacts

  try {
    const n8nUrl = process.env.N8N_WEBHOOK_URL
    if (n8nUrl && channelType) {
      await fetch(`${n8nUrl}/webhook/send-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelType,
          channelId: conversation.channel_id,
          to: channelType === 'whatsapp' ? contact?.phone : contact?.instagram_username,
          content,
          agentName,
          conversationId,
        }),
      })
    }
  } catch {
    // n8n failure doesn't block the response — message is already saved
  }

  return NextResponse.json(message)
}
