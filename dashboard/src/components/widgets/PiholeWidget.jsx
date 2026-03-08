'use client'

import { useCallback, useState } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import { Shield, ShieldOff, Loader } from 'lucide-react'

async function fetchPihole() {
  const res = await fetch('/api/pihole')
  if (!res.ok) throw new Error('Pi-hole fetch failed')
  return res.json()
}

const DISABLE_OPTIONS = [
  { label: '30s',  seconds: 30 },
  { label: '5m',   seconds: 300 },
  { label: '30m',  seconds: 1800 },
  { label: 'Perm', seconds: null },
]

export function PiholeWidget() {
  const { data, isLoading, error } = usePolling(useCallback(fetchPihole, []), 30000)
  const [actionState, setActionState] = useState('idle') // idle | loading | done | error
  const [showDisableMenu, setShowDisableMenu] = useState(false)

  async function setBlocking(blocking, timer = null) {
    setActionState('loading')
    setShowDisableMenu(false)
    try {
      const res = await fetch('/api/pihole/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blocking, timer }),
      })
      setActionState(res.ok ? 'done' : 'error')
    } catch {
      setActionState('error')
    }
    setTimeout(() => setActionState('idle'), 3000)
  }

  const isBlocking = data?.blocking === true

  return (
    <GlassCard className="col-span-12 md:col-span-6 xl:col-span-4">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="w-5 h-5 text-blue-400" />
        <h2 className="font-semibold text-white">Pi-hole</h2>
        {data && (
          <span className={`ml-auto text-xs font-medium px-2 py-0.5 rounded-full ${
            isBlocking ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
          }`}>
            {isBlocking ? 'Blocking' : 'Disabled'}
          </span>
        )}
      </div>

      {isLoading && <Skeleton />}
      {error && <p className="text-red-400 text-sm">Error: {error}</p>}

      {data && !error && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Queries today" value={data.queries_today.toLocaleString()} />
            <Stat label="Blocked" value={data.blocked_today.toLocaleString()} color="text-red-400" />
            <Stat label="Block rate" value={`${Number(data.block_percent).toFixed(1)}%`} />
            <Stat label="Active clients" value={data.clients} />
          </div>

          <div className="text-xs text-white/40 text-center">
            {data.domains_blocked.toLocaleString()} domains on blocklist
          </div>

          {/* Toggle controls */}
          <div className="pt-2 border-t border-white/10 flex gap-2 relative">
            {isBlocking ? (
              <>
                <button
                  onClick={() => setShowDisableMenu(m => !m)}
                  disabled={actionState === 'loading'}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-sm transition-colors disabled:opacity-40"
                >
                  {actionState === 'loading'
                    ? <Loader className="w-4 h-4 animate-spin" />
                    : <ShieldOff className="w-4 h-4" />}
                  Disable
                </button>
                {showDisableMenu && (
                  <div className="absolute bottom-12 left-0 bg-gray-900 border border-white/10 rounded-xl p-2 flex gap-1 z-10 shadow-xl">
                    {DISABLE_OPTIONS.map(opt => (
                      <button
                        key={opt.label}
                        onClick={() => setBlocking(false, opt.seconds)}
                        className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/70 hover:text-red-400 text-xs transition-colors"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <button
                onClick={() => setBlocking(true)}
                disabled={actionState === 'loading'}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 text-green-400 text-sm transition-colors disabled:opacity-40"
              >
                {actionState === 'loading'
                  ? <Loader className="w-4 h-4 animate-spin" />
                  : <Shield className="w-4 h-4" />}
                Enable blocking
              </button>
            )}
          </div>
        </div>
      )}
    </GlassCard>
  )
}

function Stat({ label, value, color = 'text-white' }) {
  return (
    <div className="bg-white/5 rounded-xl p-3">
      <p className={`text-lg font-bold ${color}`}>{value}</p>
      <p className="text-xs text-white/40 mt-0.5">{label}</p>
    </div>
  )
}

function Skeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="grid grid-cols-2 gap-3">
        {[1,2,3,4].map(i => <div key={i} className="h-14 bg-white/10 rounded-xl" />)}
      </div>
    </div>
  )
}
