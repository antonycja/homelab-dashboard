import { NextResponse } from 'next/server'

const BASE = process.env.PIHOLE_URL
const PASSWORD = process.env.PIHOLE_PASSWORD

// Module-level SID cache — persists across requests in the same process
let cachedSid = null
let sidExpiry = 0

async function getSid() {
  if (cachedSid && Date.now() < sidExpiry) return cachedSid

  const res = await fetch(`${BASE}/api/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: PASSWORD }),
  })
  const data = await res.json()
  if (!data.session?.sid) throw new Error('Pi-hole auth failed')

  cachedSid = data.session.sid
  // validity is in seconds; subtract 15s buffer
  sidExpiry = Date.now() + ((data.session.validity ?? 300) - 15) * 1000
  return cachedSid
}

export async function GET() {
  try {
    const sid = await getSid()
    const headers = { 'X-FTL-SID': sid }

    const [summaryRes, blockingRes] = await Promise.all([
      fetch(`${BASE}/api/stats/summary`, { headers, next: { revalidate: 0 } }),
      fetch(`${BASE}/api/dns/blocking`, { headers, next: { revalidate: 0 } }),
    ])

    const summary = await summaryRes.json()
    const blocking = await blockingRes.json()

    // Pi-hole v6 returns boolean true/false, but some builds return "enabled"/"disabled"
    const isBlocking = blocking.blocking === true || blocking.blocking === 'enabled'
    return NextResponse.json({
      blocking: isBlocking,
      queries_today: summary.queries?.total ?? 0,
      blocked_today: summary.queries?.blocked ?? 0,
      block_percent: summary.queries?.percent_blocked ?? 0,
      domains_blocked: summary.gravity?.domains_being_blocked ?? 0,
      clients: summary.clients?.active ?? 0,
    })
  } catch (err) {
    // Reset cached SID on auth errors
    cachedSid = null
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
