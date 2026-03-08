import { NextResponse } from 'next/server'

const BASE = process.env.PIHOLE_URL
const PASSWORD = process.env.PIHOLE_PASSWORD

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
  sidExpiry = Date.now() + ((data.session.validity ?? 300) - 15) * 1000
  return cachedSid
}

// POST body: { blocking: true|false, timer?: seconds (null = permanent) }
export async function POST(request) {
  try {
    const { blocking, timer = null } = await request.json()
    const sid = await getSid()

    const res = await fetch(`${BASE}/api/dns/blocking`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-FTL-SID': sid },
      body: JSON.stringify({ blocking, timer }),
    })
    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.error ?? 'Failed' }, { status: res.status })
    return NextResponse.json({ blocking: data.blocking })
  } catch (err) {
    cachedSid = null
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
