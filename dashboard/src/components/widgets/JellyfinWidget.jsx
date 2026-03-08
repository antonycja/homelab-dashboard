'use client'

import { useCallback } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import { Play, User, Film, Tv, Music } from 'lucide-react'

async function fetchJellyfin() {
  const res = await fetch('/api/jellyfin')
  if (!res.ok) throw new Error('Jellyfin fetch failed')
  return res.json()
}

async function fetchLibrary() {
  const res = await fetch('/api/jellyfin/library')
  if (!res.ok) throw new Error('Library fetch failed')
  return res.json()
}

export function JellyfinWidget() {
  const sessions = usePolling(useCallback(fetchJellyfin, []), 15000)
  const library = usePolling(useCallback(fetchLibrary, []), 60000)

  return (
    <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4">
      <div className="flex items-center gap-2 mb-4">
        <Play className="w-5 h-5 text-blue-400" />
        <h2 className="font-semibold text-white">Jellyfin</h2>
        {sessions.data && (
          <span className="ml-auto text-xs text-white/50">
            {sessions.data.active_streams} stream{sessions.data.active_streams !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Library counts */}
      {library.data && !library.error && (
        <div className="grid grid-cols-3 gap-2 mb-4">
          <LibStat icon={<Film className="w-3.5 h-3.5 text-yellow-400" />} label="Movies" value={library.data.movies} />
          <LibStat icon={<Tv className="w-3.5 h-3.5 text-blue-400" />} label="Shows" value={library.data.shows} />
          <LibStat icon={<Music className="w-3.5 h-3.5 text-purple-400" />} label="Songs" value={library.data.songs} />
        </div>
      )}

      {/* Active streams */}
      {sessions.isLoading && <Skeleton />}
      {sessions.error && <p className="text-red-400 text-sm">Error: {sessions.error}</p>}

      {sessions.data && !sessions.error && (
        <div className="border-t border-white/10 pt-3">
          <p className="text-xs text-white/40 mb-2">Active Streams</p>
          {sessions.data.sessions.length === 0 ? (
            <p className="text-white/30 text-sm">No active streams</p>
          ) : (
            <div className="space-y-2">
              {sessions.data.sessions.map((s, i) => (
                <div key={i} className="flex items-start gap-2 text-sm bg-white/5 rounded-lg p-2">
                  <User className="w-4 h-4 text-white/50 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-white truncate">{s.title}</p>
                    <p className="text-white/50 text-xs">{s.user} · {s.client}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </GlassCard>
  )
}

function LibStat({ icon, label, value }) {
  return (
    <div className="bg-white/5 rounded-lg p-2 text-center">
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="font-bold text-white text-sm">{value}</p>
      <p className="text-white/40 text-xs">{label}</p>
    </div>
  )
}

function Skeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      <div className="h-12 bg-white/10 rounded-lg" />
    </div>
  )
}
