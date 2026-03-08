'use client'

import { useCallback } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import { formatSpeed, formatBytes } from '@/lib/utils'
import { ArrowDown, ArrowUp, Wifi } from 'lucide-react'

async function fetchNetwork() {
  const res = await fetch('/api/system')
  if (!res.ok) throw new Error('Fetch failed')
  const data = await res.json()
  return data.network
}

export function NetworkWidget() {
  const { data, isLoading, error } = usePolling(useCallback(fetchNetwork, []), 5000)

  return (
    <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4">
      <div className="flex items-center gap-2 mb-4">
        <Wifi className="w-5 h-5 text-blue-400" />
        <h2 className="font-semibold text-white">Network</h2>
      </div>

      {isLoading && <Skeleton />}
      {error && <p className="text-red-400 text-sm">Error: {error}</p>}

      {data && !error && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/5 rounded-xl p-3 text-center">
              <ArrowDown className="w-4 h-4 text-green-400 mx-auto mb-1" />
              <p className="text-lg font-bold text-white font-mono">{formatSpeed(data.bytes_recv_ps)}</p>
              <p className="text-xs text-white/40">Download</p>
            </div>
            <div className="bg-white/5 rounded-xl p-3 text-center">
              <ArrowUp className="w-4 h-4 text-blue-400 mx-auto mb-1" />
              <p className="text-lg font-bold text-white font-mono">{formatSpeed(data.bytes_sent_ps)}</p>
              <p className="text-xs text-white/40">Upload</p>
            </div>
          </div>
          <div className="flex justify-between text-xs text-white/40 pt-1 border-t border-white/10">
            <span>Total RX: {formatBytes(data.total_recv_gb * 1e9)}</span>
            <span>Total TX: {formatBytes(data.total_sent_gb * 1e9)}</span>
          </div>
        </div>
      )}
    </GlassCard>
  )
}

function Skeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="grid grid-cols-2 gap-3">
        <div className="h-20 bg-white/10 rounded-xl" />
        <div className="h-20 bg-white/10 rounded-xl" />
      </div>
    </div>
  )
}
