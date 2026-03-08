'use client'

import { useCallback, useState } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import { formatBytes, formatSpeed } from '@/lib/utils'
import { Download, Upload, Pause, Play, Trash2, ArrowDownUp } from 'lucide-react'

async function fetchTorrents() {
  const res = await fetch('/api/qbittorrent/torrents')
  if (!res.ok) throw new Error('qBittorrent fetch failed')
  return res.json()
}

async function torrentAction(action, hash, deleteFiles = false) {
  const res = await fetch('/api/qbittorrent/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, hash, deleteFiles }),
  })
  if (!res.ok) throw new Error('Action failed')
}

const STATE_COLORS = {
  downloading: 'text-blue-400',
  seeding: 'text-green-400',
  pausedDL: 'text-yellow-400',
  pausedUP: 'text-yellow-400',
  stalledDL: 'text-orange-400',
  error: 'text-red-400',
}

function etaLabel(seconds) {
  if (!seconds || seconds >= 8640000) return '∞'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export function TorrentListWidget() {
  const { data, isLoading, error, } = usePolling(useCallback(fetchTorrents, []), 5000)
  const [pending, setPending] = useState({})
  const [confirmDelete, setConfirmDelete] = useState(null)

  async function handleAction(action, hash) {
    setPending(p => ({ ...p, [hash]: action }))
    try {
      await torrentAction(action, hash)
    } finally {
      setPending(p => { const n = { ...p }; delete n[hash]; return n })
    }
  }

  const allTorrents = Array.isArray(data) ? data : []
  const torrents = allTorrents.filter(t => t.progress < 1)
  const totalDl = allTorrents.reduce((s, t) => s + t.dlspeed, 0)
  const totalUl = allTorrents.reduce((s, t) => s + t.upspeed, 0)

  return (
    <GlassCard className="col-span-12 xl:col-span-8">
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <ArrowDownUp className="w-5 h-5 text-blue-400 shrink-0" />
        <h2 className="font-semibold text-white">Torrents</h2>
        <span className="text-white/40 text-xs">{torrents.length} active</span>
        <div className="ml-auto flex gap-4 text-sm">
          <span className="flex items-center gap-1 text-green-400">
            <Download className="w-3 h-3" />{formatSpeed(totalDl)}
          </span>
          <span className="flex items-center gap-1 text-blue-400">
            <Upload className="w-3 h-3" />{formatSpeed(totalUl)}
          </span>
        </div>
      </div>

      {isLoading && <Skeleton />}
      {error && <p className="text-red-400 text-sm">Error: {error}</p>}

      {!isLoading && !error && torrents.length === 0 && (
        <p className="text-white/40 text-sm">No torrents</p>
      )}

      {torrents.length > 0 && (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {torrents.map(t => {
            const isPaused = t.state.startsWith('paused')
            const stateColor = STATE_COLORS[t.state] ?? 'text-white/50'
            const isBusy = !!pending[t.hash]

            return (
              <div key={t.hash} className="bg-white/5 rounded-xl p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-white truncate" title={t.name}>{t.name}</p>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs mt-0.5">
                      <span className={stateColor}>{t.state}</span>
                      <span className="text-white/40">{formatBytes(t.size)}</span>
                      {t.dlspeed > 0 && <span className="text-green-400">{formatSpeed(t.dlspeed)}</span>}
                      {t.eta > 0 && t.eta < 8640000 && <span className="text-white/40">ETA {etaLabel(t.eta)}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => handleAction(isPaused ? 'resume' : 'pause', t.hash)}
                      disabled={isBusy}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/5 active:bg-white/20 hover:bg-white/15 disabled:opacity-40 transition-colors"
                      title={isPaused ? 'Resume' : 'Pause'}
                    >
                      {isPaused
                        ? <Play className="w-4 h-4 text-green-400" />
                        : <Pause className="w-4 h-4 text-yellow-400" />}
                    </button>
                    {confirmDelete === t.hash ? (
                      <div className="flex gap-1">
                        <button
                          onClick={() => { handleAction('delete', t.hash); setConfirmDelete(null) }}
                          className="min-h-[44px] px-3 rounded-xl bg-red-500/20 active:bg-red-500/50 hover:bg-red-500/40 text-red-400 text-xs font-medium transition-colors"
                        >Delete</button>
                        <button
                          onClick={() => setConfirmDelete(null)}
                          className="min-h-[44px] px-3 rounded-xl bg-white/5 active:bg-white/20 hover:bg-white/15 text-white/60 text-xs transition-colors"
                        >Cancel</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDelete(t.hash)}
                        disabled={isBusy}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/5 active:bg-red-500/30 hover:bg-red-500/20 disabled:opacity-40 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all duration-1000"
                    style={{ width: `${(t.progress * 100).toFixed(1)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-white/30">
                  <span>{(t.progress * 100).toFixed(1)}%</span>
                  <span>{formatBytes(t.downloaded)} / {formatBytes(t.size)}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </GlassCard>
  )
}

function Skeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      {[1, 2, 3].map(i => <div key={i} className="h-16 bg-white/10 rounded-xl" />)}
    </div>
  )
}
