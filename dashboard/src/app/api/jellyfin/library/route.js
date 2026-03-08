import { NextResponse } from 'next/server'

const BASE = process.env.JELLYFIN_URL
const KEY = process.env.JELLYFIN_API_KEY

export async function GET() {
  try {
    const res = await fetch(`${BASE}/Items/Counts?api_key=${KEY}`, {
      next: { revalidate: 0 },
    })
    if (!res.ok) throw new Error(`Jellyfin responded ${res.status}`)
    const data = await res.json()
    return NextResponse.json({
      movies: data.MovieCount ?? 0,
      shows: data.SeriesCount ?? 0,
      episodes: data.EpisodeCount ?? 0,
      songs: data.SongCount ?? 0,
    })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
