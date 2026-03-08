import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const url = `${process.env.EXPORTER_URL}/metrics`
    const res = await fetch(url, { next: { revalidate: 0 } })
    if (!res.ok) throw new Error(`Exporter responded ${res.status}`)
    const data = await res.json()
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
