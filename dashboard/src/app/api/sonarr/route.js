import { NextResponse } from 'next/server'

const BASE = process.env.SONARR_URL
const KEY = process.env.SONARR_API_KEY

export async function GET() {
  try {
    const headers = { 'X-Api-Key': KEY }

    const [seriesRes, missingRes] = await Promise.all([
      fetch(`${BASE}/api/v3/series`, { headers, next: { revalidate: 0 } }),
      fetch(`${BASE}/api/v3/wanted/missing?pageSize=1`, { headers, next: { revalidate: 0 } }),
    ])

    const series = await seriesRes.json()
    const missing = await missingRes.json()

    return NextResponse.json({
      total: series.length,
      monitored: series.filter(s => s.monitored).length,
      missing_episodes: missing.totalRecords,
    })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
