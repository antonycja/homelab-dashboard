'use client'

import { useCallback } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import { ProgressBar } from '@/components/shared/ProgressBar'
import { Thermometer, Cpu } from 'lucide-react'
import { formatSpeed } from '@/lib/utils'

async function fetchPi() {
  const res = await fetch('/api/pi')
  if (!res.ok) throw new Error('Pi exporter unreachable')
  return res.json()
}

function TempColor(c) {
  if (c >= 80) return 'text-red-400'
  if (c >= 65) return 'text-yellow-400'
  return 'text-green-400'
}

export function PiStatsWidget() {
  const { data, isLoading, error } = usePolling(useCallback(fetchPi, []), 10000)

  return (
    <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4">
      <div className="flex items-center gap-2 mb-4">
        <Cpu className="w-5 h-5 text-pink-400" />
        <h2 className="font-semibold text-white">Raspberry Pi</h2>
        {data?.temp_c != null && (
          <span className={`ml-auto flex items-center gap-1 text-sm font-medium ${TempColor(data.temp_c)}`}>
            <Thermometer className="w-4 h-4" />
            {data.temp_c}°C
          </span>
        )}
      </div>

      {isLoading && <Skeleton />}

      {error && (
        <div className="text-center py-4">
          <p className="text-red-400 text-sm">Exporter offline</p>
          <p className="text-white/30 text-xs mt-1">Run pi_stats.py on the Pi</p>
        </div>
      )}

      {data && !error && (
        <div className="space-y-4">
          <ProgressBar label="CPU" percent={data.cpu.percent} />
          <ProgressBar
            label="RAM"
            percent={data.ram.percent}
            sublabel={`${data.ram.used_gb} / ${data.ram.total_gb} GB`}
          />
          <ProgressBar
            label="SD Card"
            percent={data.disk.percent}
            sublabel={`${data.disk.used_gb} / ${data.disk.total_gb} GB`}
          />
          {data.network && (
            <div className="flex justify-between text-xs text-white/50 pt-1 border-t border-white/10">
              <span>↓ {formatSpeed(data.network.bytes_recv_ps)}</span>
              <span>↑ {formatSpeed(data.network.bytes_sent_ps)}</span>
            </div>
          )}
        </div>
      )}
    </GlassCard>
  )
}

function Skeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2, 3].map(i => <div key={i} className="h-6 bg-white/10 rounded" />)}
    </div>
  )
}
