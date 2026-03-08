import { NextResponse } from 'next/server'

const BASE = process.env.JELLYFIN_URL
const KEY = process.env.JELLYFIN_API_KEY

export async function GET() {
  try {
    const res = await fetch(`${BASE}/Sessions?api_key=${KEY}`, {
      next: { revalidate: 0 },
    })
    if (!res.ok) throw new Error(`Jellyfin responded ${res.status}`)
    const sessions = await res.json()

    const active = sessions.filter(s => s.NowPlayingItem)
    return NextResponse.json({
      active_streams: active.length,
      sessions: active.map(s => ({
        user: s.UserName,
        title: s.NowPlayingItem?.Name,
        type: s.NowPlayingItem?.Type,
        client: s.Client,
      })),
    })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
