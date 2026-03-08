import { NextResponse } from 'next/server'

const BASE = process.env.QBIT_URL

async function login() {
  const res = await fetch(`${BASE}/api/v2/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      username: process.env.QBIT_USERNAME,
      password: process.env.QBIT_PASSWORD,
    }),
  })
  const cookie = res.headers.get('set-cookie') ?? ''
  const sid = cookie.match(/SID=([^;]+)/)?.[1]
  if (!sid) throw new Error('qBittorrent login failed')
  return sid
}

export async function GET() {
  try {
    const sid = await login()
    const headers = { Cookie: `SID=${sid}` }
    const res = await fetch(`${BASE}/api/v2/torrents/info`, { headers, next: { revalidate: 0 } })
    const torrents = await res.json()
    return NextResponse.json(torrents.map(t => ({
      hash: t.hash,
      name: t.name,
      state: t.state,
      progress: t.progress,
      dlspeed: t.dlspeed,
      upspeed: t.upspeed,
      eta: t.eta,
      size: t.size,
      downloaded: t.downloaded,
      num_seeds: t.num_seeds,
      num_leechs: t.num_leechs,
    })))
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
