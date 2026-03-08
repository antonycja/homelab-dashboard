import { NextResponse } from 'next/server'

const BASE = process.env.RADARR_URL
const KEY = process.env.RADARR_API_KEY

export async function GET() {
  try {
    const headers = { 'X-Api-Key': KEY }

    const [moviesRes, missingRes] = await Promise.all([
      fetch(`${BASE}/api/v3/movie`, { headers, next: { revalidate: 0 } }),
      fetch(`${BASE}/api/v3/wanted/missing?pageSize=1`, { headers, next: { revalidate: 0 } }),
    ])

    const movies = await moviesRes.json()
    const missing = await missingRes.json()

    return NextResponse.json({
      total: movies.length,
      downloaded: movies.filter(m => m.hasFile).length,
      missing: missing.totalRecords,
    })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
