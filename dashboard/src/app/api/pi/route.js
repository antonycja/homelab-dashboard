import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const res = await fetch(`${process.env.PI_EXPORTER_URL}/metrics`, {
      next: { revalidate: 0 },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`Pi exporter responded ${res.status}`)
    const data = await res.json()
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
