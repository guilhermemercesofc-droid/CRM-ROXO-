import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { instanceName, channelId } = await request.json()
  if (!instanceName) return NextResponse.json({ error: 'Missing instanceName' }, { status: 400 })

  const evolutionApiUrl = process.env.EVOLUTION_API_URL
  const evolutionApiKey = process.env.EVOLUTION_API_KEY

  try {
    // Create instance if it doesn't exist (ignore error if already exists)
    await fetch(`${evolutionApiUrl}/instance/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: evolutionApiKey! },
      body: JSON.stringify({ instanceName, qrcode: true, integration: 'WHATSAPP-BAILEYS' }),
    })

    // Trigger connection — Evolution API will send QR via webhook
    await fetch(`${evolutionApiUrl}/instance/connect/${instanceName}`, {
      headers: { apikey: evolutionApiKey! },
    })

    // Poll the channel credentials for QR code (webhook stores it there)
    if (channelId) {
      const service = createServiceClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      )

      for (let i = 0; i < 6; i++) {
        await new Promise(r => setTimeout(r, 2000))
        const { data: channel } = await service
          .from('channels')
          .select('credentials')
          .eq('id', channelId)
          .single()

        const creds = channel?.credentials as Record<string, unknown> | null
        if (creds?.qrCode) {
          return NextResponse.json({ qrCode: creds.qrCode })
        }
      }
    }

    return NextResponse.json({ error: 'QR code not ready. Try again in a few seconds.' }, { status: 503 })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch QR code', detail: String(err) }, { status: 500 })
  }
}
