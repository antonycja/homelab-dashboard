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

    const [infoRes, speedRes] = await Promise.all([
      fetch(`${BASE}/api/v2/transfer/info`, { headers, next: { revalidate: 0 } }),
      fetch(`${BASE}/api/v2/torrents/info?filter=active`, { headers, next: { revalidate: 0 } }),
    ])

    const info = await infoRes.json()
    const torrents = await speedRes.json()

    return NextResponse.json({
      dl_speed: info.dl_info_speed,
      up_speed: info.up_info_speed,
      dl_total: info.dl_info_data,
      up_total: info.up_info_data,
      active_torrents: torrents.length,
    })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
