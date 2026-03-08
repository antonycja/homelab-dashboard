'use client'

import { useCallback } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import { Film, Tv } from 'lucide-react'

async function fetchRadarr() {
  const res = await fetch('/api/radarr')
  if (!res.ok) throw new Error('Radarr fetch failed')
  return res.json()
}

async function fetchSonarr() {
  const res = await fetch('/api/sonarr')
  if (!res.ok) throw new Error('Sonarr fetch failed')
  return res.json()
}

export function LibraryStatsWidget() {
  const radarr = usePolling(useCallback(fetchRadarr, []), 60000)
  const sonarr = usePolling(useCallback(fetchSonarr, []), 60000)

  return (
    <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4">
      <h2 className="font-semibold text-white mb-4">Library</h2>

      <div className="space-y-4">
        <Section
          icon={<Film className="w-4 h-4 text-yellow-400" />}
          label="Movies"
          isLoading={radarr.isLoading}
          error={radarr.error}
        >
          {radarr.data && (
            <div className="flex gap-4 text-sm">
              <Stat label="Total" value={radarr.data.total} />
              <Stat label="Downloaded" value={radarr.data.downloaded} />
              <Stat label="Missing" value={radarr.data.missing} warn={radarr.data.missing > 0} />
            </div>
          )}
        </Section>

        <Section
          icon={<Tv className="w-4 h-4 text-blue-400" />}
          label="TV Shows"
          isLoading={sonarr.isLoading}
          error={sonarr.error}
        >
          {sonarr.data && (
            <div className="flex gap-4 text-sm">
              <Stat label="Series" value={sonarr.data.total} />
              <Stat label="Monitored" value={sonarr.data.monitored} />
              <Stat label="Missing Ep." value={sonarr.data.missing_episodes} warn={sonarr.data.missing_episodes > 0} />
            </div>
          )}
        </Section>
      </div>
    </GlassCard>
  )
}

function Section({ icon, label, isLoading, error, children }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-white/70">
        {icon}
        <span className="text-sm font-medium">{label}</span>
      </div>
      {isLoading && <div className="h-5 bg-white/10 rounded animate-pulse" />}
      {error && <p className="text-red-400 text-xs">Error: {error}</p>}
      {children}
    </div>
  )
}

function Stat({ label, value, warn }) {
  return (
    <div className="text-center">
      <p className={`font-bold text-lg ${warn ? 'text-yellow-400' : 'text-white'}`}>{value}</p>
      <p className="text-white/50 text-xs">{label}</p>
    </div>
  )
}
