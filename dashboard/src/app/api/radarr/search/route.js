import { NextResponse } from 'next/server'

const BASE = process.env.RADARR_URL
const KEY = process.env.RADARR_API_KEY

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const term = searchParams.get('q')
  if (!term) return NextResponse.json({ error: 'Missing query' }, { status: 400 })

  try {
    const res = await fetch(
      `${BASE}/api/v3/movie/lookup?term=${encodeURIComponent(term)}`,
      { headers: { 'X-Api-Key': KEY }, next: { revalidate: 0 } }
    )
    const results = await res.json()
    return NextResponse.json(results.slice(0, 10).map(m => ({
      tmdbId: m.tmdbId,
      title: m.title,
      year: m.year,
      overview: m.overview?.slice(0, 150),
      poster: m.remotePoster,
      inLibrary: m.hasFile || m.id != null,
      monitored: m.monitored,
    })))
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
