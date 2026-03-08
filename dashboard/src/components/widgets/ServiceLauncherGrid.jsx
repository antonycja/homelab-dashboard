'use client'

import { useState } from 'react'
import { GlassCard } from '@/components/shared/GlassCard'
import { SERVICES } from '@/lib/constants'
import {
  Tv, Film, Monitor, Download, Search, Clapperboard, Activity, Shield, RefreshCw, Check, Loader
} from 'lucide-react'

const ICON_MAP = {
  tv: Tv,
  film: Film,
  monitor: Monitor,
  download: Download,
  search: Search,
  clapperboard: Clapperboard,
  activity: Activity,
  shield: Shield,
}

export function ServiceLauncherGrid({ serverIp }) {
  const [watchtowerState, setWatchtowerState] = useState('idle')

  async function triggerWatchtower() {
    setWatchtowerState('loading')
    try {
      const res = await fetch('/api/watchtower', { method: 'POST' })
      setWatchtowerState(res.ok ? 'done' : 'error')
    } catch {
      setWatchtowerState('error')
    }
    setTimeout(() => setWatchtowerState('idle'), 4000)
  }

  return (
    <GlassCard className="col-span-12">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-white">Services</h2>
        <button
          onClick={triggerWatchtower}
          disabled={watchtowerState !== 'idle'}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-colors ${
            watchtowerState === 'done'    ? 'bg-green-500/20 border-green-500/30 text-green-400' :
            watchtowerState === 'error'   ? 'bg-red-500/20 border-red-500/30 text-red-400' :
            watchtowerState === 'loading' ? 'bg-white/5 border-white/10 text-white/40' :
            'bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white'
          }`}
        >
          {watchtowerState === 'loading' ? <Loader className="w-3 h-3 animate-spin" /> :
           watchtowerState === 'done'    ? <Check className="w-3 h-3" /> :
                                          <RefreshCw className="w-3 h-3" />}
          {watchtowerState === 'done'    ? 'Update triggered' :
           watchtowerState === 'error'   ? 'Update failed' :
           watchtowerState === 'loading' ? 'Triggering...' : 'Check for updates'}
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {SERVICES.map(service => {
          const Icon = ICON_MAP[service.icon] ?? Activity
          const url = `http://${serverIp}:${service.port}`
          return (
            <a
              key={service.name}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white/5 hover:bg-white/10 active:bg-white/15 border border-white/10 hover:border-white/20 transition-all group"
            >
              <Icon
                className="w-7 h-7 group-hover:scale-110 transition-transform"
                style={{ color: service.color }}
              />
              <span className="text-xs text-white/70 text-center leading-tight">{service.name}</span>
            </a>
          )
        })}
      </div>
    </GlassCard>
  )
}
