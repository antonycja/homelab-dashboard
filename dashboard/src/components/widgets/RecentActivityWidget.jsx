'use client'

import { useCallback } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import { Film, Tv, Clock } from 'lucide-react'

async function fetchRecent() {
  const [moviesRes, showsRes] = await Promise.all([
    fetch('/api/radarr/recent'),
    fetch('/api/sonarr/recent'),
  ])
  const movies = moviesRes.ok ? await moviesRes.json() : []
  const shows = showsRes.ok ? await showsRes.json() : []
  return [...movies, ...shows].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10)
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export function RecentActivityWidget() {
  const { data, isLoading, error } = usePolling(useCallback(fetchRecent, []), 60000)

  return (
    <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-blue-400" />
        <h2 className="font-semibold text-white">Recent Activity</h2>
      </div>

      {isLoading && <Skeleton />}
      {error && <p className="text-red-400 text-sm">Error: {error}</p>}

      {data && !error && data.length === 0 && (
        <p className="text-white/40 text-sm">No recent activity</p>
      )}

      {data && !error && data.length > 0 && (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {data.map((item, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              {item.type === 'movie'
                ? <Film className="w-4 h-4 text-yellow-400 shrink-0" />
                : <Tv className="w-4 h-4 text-blue-400 shrink-0" />}
              <span className="text-white/80 truncate flex-1" title={item.title}>{item.title}</span>
              <span className="text-white/30 text-xs shrink-0">{timeAgo(item.date)}</span>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  )
}

function Skeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      {[1, 2, 3, 4].map(i => <div key={i} className="h-6 bg-white/10 rounded" />)}
    </div>
  )
}
