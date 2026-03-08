'use client'

import { useCallback } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import { formatSpeed, formatBytes } from '@/lib/utils'
import { Download, Upload, ArrowDownUp } from 'lucide-react'

async function fetchQbit() {
  const res = await fetch('/api/qbittorrent')
  if (!res.ok) throw new Error('qBittorrent fetch failed')
  return res.json()
}

export function QbittorrentWidget() {
  const { data, isLoading, error } = usePolling(useCallback(fetchQbit, []), 5000)

  return (
    <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4">
      <div className="flex items-center gap-2 mb-4">
        <ArrowDownUp className="w-5 h-5 text-blue-400" />
        <h2 className="font-semibold text-white">qBittorrent</h2>
        {data && (
          <span className="ml-auto text-xs text-white/50">{data.active_torrents} active</span>
        )}
      </div>

      {isLoading && <Skeleton />}
      {error && <p className="text-red-400 text-sm">Error: {error}</p>}

      {data && !error && (
        <div className="space-y-3">
          <Stat icon={<Download className="w-4 h-4 text-green-400" />} label="Download" value={formatSpeed(data.dl_speed)} />
          <Stat icon={<Upload className="w-4 h-4 text-blue-400" />} label="Upload" value={formatSpeed(data.up_speed)} />
          <div className="pt-2 border-t border-white/10 flex justify-between text-xs text-white/50">
            <span>Session DL: {formatBytes(data.dl_total)}</span>
            <span>Session UL: {formatBytes(data.up_total)}</span>
          </div>
        </div>
      )}
    </GlassCard>
  )
}

function Stat({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      {icon}
      <span className="text-white/70 text-sm">{label}</span>
      <span className="ml-auto font-mono text-white font-medium">{value}</span>
    </div>
  )
}

function Skeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2].map(i => (
        <div key={i} className="h-6 bg-white/10 rounded" />
      ))}
    </div>
  )
}
