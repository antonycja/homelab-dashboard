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

// POST /api/qbittorrent/action  body: { action: 'pause'|'resume'|'delete', hash, deleteFiles? }
export async function POST(request) {
  try {
    const { action, hash, deleteFiles = false } = await request.json()
    if (!['pause', 'resume', 'delete'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const sid = await login()
    const headers = {
      Cookie: `SID=${sid}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    }

    const endpoint = action === 'delete' ? 'torrents/delete' : `torrents/${action}`
    const body = action === 'delete'
      ? new URLSearchParams({ hashes: hash, deleteFiles: String(deleteFiles) })
      : new URLSearchParams({ hashes: hash })

    await fetch(`${BASE}/api/v2/${endpoint}`, { method: 'POST', headers, body })
    return NextResponse.json({ status: 'ok', action, hash })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
