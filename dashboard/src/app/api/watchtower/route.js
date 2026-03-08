import { NextResponse } from 'next/server'

export async function POST() {
  try {
    const res = await fetch('http://watchtower:8080/v1/update', {
      method: 'POST',
      headers: { Authorization: 'Bearer homelab-watchtower-token' },
    })
    if (!res.ok) throw new Error(`Watchtower responded ${res.status}`)
    return NextResponse.json({ status: 'triggered' })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
