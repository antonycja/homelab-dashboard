'use client'

import { useCallback, useState } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import { ProgressBar } from '@/components/shared/ProgressBar'
import { StatusDot } from '@/components/shared/StatusDot'
import { Cpu, RotateCcw, Square } from 'lucide-react'

async function fetchSystem() {
  const res = await fetch('/api/system')
  if (!res.ok) throw new Error('System fetch failed')
  return res.json()
}

async function containerAction(action, name) {
  const res = await fetch('/api/containers/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, name }),
  })
  if (!res.ok) throw new Error('Action failed')
}

const HIDDEN_CONTAINERS = ['flaresolverr', 'uptime-kuma']

export function SystemHealthWidget() {
  const { data, isLoading, error } = usePolling(useCallback(fetchSystem, []), 10000)
  const [pending, setPending] = useState({})

  async function handleAction(action, name) {
    setPending(p => ({ ...p, [name]: action }))
    try {
      await containerAction(action, name)
    } finally {
      setPending(p => { const n = { ...p }; delete n[name]; return n })
    }
  }

  return (
    <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4">
      <div className="flex items-center gap-2 mb-4">
        <Cpu className="w-5 h-5 text-blue-400" />
        <h2 className="font-semibold text-white">System Health</h2>
      </div>

      {isLoading && <Skeleton />}
      {error && <p className="text-red-400 text-sm">Error: {error}</p>}

      {data && !error && (
        <div className="space-y-4">
          <ProgressBar label="CPU" percent={data.cpu.percent} />
          <ProgressBar
            label="RAM"
            percent={data.ram.percent}
            sublabel={`${data.ram.used_gb} / ${data.ram.total_gb} GB`}
          />
          {Object.entries(data.disks || {}).map(([key, disk]) => (
            <ProgressBar
              key={key}
              label={`Disk (${disk.mount})`}
              percent={disk.percent}
              sublabel={`${disk.used_gb} / ${disk.total_gb} GB`}
            />
          ))}

          <div className="pt-2 border-t border-white/10">
            <p className="text-xs text-white/50 mb-2">Containers</p>
            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
              {(data.containers || []).filter(c => !HIDDEN_CONTAINERS.includes(c.name)).map(c => {
                const isBusy = !!pending[c.name]
                return (
                  <div key={c.name} className="flex items-center gap-2 text-sm text-white/80">
                    <StatusDot status={c.status} />
                    <span className="truncate flex-1">{c.name}</span>
                    <span className="text-white/30 text-xs">{c.status}</span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleAction('restart', c.name)}
                        disabled={isBusy}
                        title="Restart"
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white/10 active:bg-white/20 disabled:opacity-30 transition-colors"
                      >
                        <RotateCcw className={`w-3.5 h-3.5 text-blue-400 ${isBusy && pending[c.name] === 'restart' ? 'animate-spin' : ''}`} />
                      </button>
                      {c.status === 'running' && (
                        <button
                          onClick={() => handleAction('stop', c.name)}
                          disabled={isBusy}
                          title="Stop"
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white/10 active:bg-white/20 disabled:opacity-30 transition-colors"
                        >
                          <Square className="w-3.5 h-3.5 text-red-400" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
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
