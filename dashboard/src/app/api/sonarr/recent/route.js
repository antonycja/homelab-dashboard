import { NextResponse } from 'next/server'

const BASE = process.env.SONARR_URL
const KEY = process.env.SONARR_API_KEY

export async function GET() {
  try {
    const res = await fetch(
      `${BASE}/api/v3/history?pageSize=8&sortKey=date&sortDirection=descending`,
      { headers: { 'X-Api-Key': KEY }, next: { revalidate: 0 } }
    )
    const data = await res.json()
    const records = (data.records ?? []).filter(r => r.eventType === 'downloadFolderImported')
    return NextResponse.json(records.map(r => ({
      title: r.sourceTitle,
      date: r.date,
      type: 'episode',
    })))
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
