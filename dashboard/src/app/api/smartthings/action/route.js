import { NextResponse } from 'next/server'

const BASE = 'https://api.smartthings.com/v1'
const PAT = process.env.SMARTTHINGS_PAT

// POST body: { deviceId, command: 'on'|'off'|'setLevel', value?: number }
export async function POST(request) {
  try {
    const { deviceId, command, value } = await request.json()

    let cmd
    if (command === 'on' || command === 'off') {
      cmd = { component: 'main', capability: 'switch', command }
    } else if (command === 'setLevel') {
      cmd = { component: 'main', capability: 'switchLevel', command: 'setLevel', arguments: [value ?? 100] }
    } else {
      return NextResponse.json({ error: 'Unknown command' }, { status: 400 })
    }

    const res = await fetch(`${BASE}/devices/${deviceId}/commands`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAT}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ commands: [cmd] }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return NextResponse.json({ error: err.message ?? 'Command failed' }, { status: res.status })
    }

    return NextResponse.json({ status: 'ok', command, deviceId })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
