import { NextResponse } from 'next/server'

export async function GET() {
  const evolutionUrl = process.env.EVOLUTION_API_URL
  const evolutionKey = process.env.EVOLUTION_API_KEY

  try {
    // Full cycle: delete, recreate, set webhook, connect, wait for QR
    await fetch(`${evolutionUrl}/instance/delete/Teste`, { method: 'DELETE', headers: { apikey: evolutionKey! } })
    await fetch(`${evolutionUrl}/instance/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: evolutionKey! },
      body: JSON.stringify({ instanceName: 'Teste', qrcode: true, integration: 'WHATSAPP-BAILEYS' }),
    })
    await fetch(`${evolutionUrl}/webhook/set/Teste`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: evolutionKey! },
      body: JSON.stringify({ webhook: { url: 'https://crm-roxo.vercel.app/api/webhook/whatsapp', enabled: true, webhookByEvents: false, webhookBase64: false, events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE', 'QRCODE_UPDATED'] } }),
    })
    await fetch(`${evolutionUrl}/instance/connect/Teste`, { headers: { apikey: evolutionKey! } })
    await new Promise(r => setTimeout(r, 15000))

    const { createClient: createSvc } = await import('@supabase/supabase-js')
    const svc = createSvc(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
    const { data: channels } = await svc.from('channels').select('id, name, credentials').eq('type', 'whatsapp')
    const ch = (channels ?? []).find((c) => (c.credentials as Record<string, unknown>)?.instanceName === 'Teste')
    const creds = ch?.credentials as Record<string, unknown> | undefined

    return NextResponse.json({ hasQr: !!creds?.qrCode, qrSnippet: creds?.qrCode ? String(creds.qrCode).substring(0, 80) : null })
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) })
  }
}
