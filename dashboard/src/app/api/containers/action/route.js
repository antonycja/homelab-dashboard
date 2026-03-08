import { NextResponse } from 'next/server'

const EXPORTER = process.env.EXPORTER_URL

// POST /api/containers/action  body: { action: 'restart'|'stop', name }
export async function POST(request) {
  try {
    const { action, name } = await request.json()
    if (!['restart', 'stop'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    if (!name) return NextResponse.json({ error: 'Missing name' }, { status: 400 })

    const res = await fetch(`${EXPORTER}/containers/${encodeURIComponent(name)}/${action}`, {
      method: 'POST',
    })
    const data = await res.json()
    if (!res.ok) return NextResponse.json(data, { status: res.status })
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
