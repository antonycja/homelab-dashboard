import { NextResponse } from 'next/server'

const BASE = process.env.SONARR_URL
const KEY = process.env.SONARR_API_KEY

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const term = searchParams.get('q')
  if (!term) return NextResponse.json({ error: 'Missing query' }, { status: 400 })

  try {
    const res = await fetch(
      `${BASE}/api/v3/series/lookup?term=${encodeURIComponent(term)}`,
      { headers: { 'X-Api-Key': KEY }, next: { revalidate: 0 } }
    )
    const results = await res.json()
    return NextResponse.json(results.slice(0, 10).map(s => ({
      tvdbId: s.tvdbId,
      title: s.title,
      year: s.year,
      overview: s.overview?.slice(0, 150),
      poster: s.remotePoster,
      inLibrary: s.id != null,
      seasons: s.seasons?.length,
    })))
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
