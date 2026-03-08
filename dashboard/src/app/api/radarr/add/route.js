import { NextResponse } from 'next/server'

const BASE = process.env.RADARR_URL
const KEY = process.env.RADARR_API_KEY
const headers = { 'X-Api-Key': KEY, 'Content-Type': 'application/json' }

async function getDefaults() {
  const [rootRes, profileRes] = await Promise.all([
    fetch(`${BASE}/api/v3/rootfolder`, { headers }),
    fetch(`${BASE}/api/v3/qualityprofile`, { headers }),
  ])
  const roots = await rootRes.json()
  const profiles = await profileRes.json()
  return {
    rootFolderPath: roots[0]?.path,
    qualityProfileId: profiles[0]?.id,
  }
}

// POST body: { tmdbId, title, year }
export async function POST(request) {
  try {
    const { tmdbId, title, year } = await request.json()
    const { rootFolderPath, qualityProfileId } = await getDefaults()

    const res = await fetch(`${BASE}/api/v3/movie`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        tmdbId, title, year,
        qualityProfileId,
        rootFolderPath,
        monitored: true,
        addOptions: { searchForMovie: true },
      }),
    })
    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.message ?? 'Failed' }, { status: res.status })
    return NextResponse.json({ status: 'added', title: data.title })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
