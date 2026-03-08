'use client'

import { useCallback, useState } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { GlassCard } from '@/components/shared/GlassCard'
import {
  Zap, Lightbulb, Thermometer, Wind, Radio, DoorOpen, Loader
} from 'lucide-react'

async function fetchDevices() {
  const res = await fetch('/api/smartthings')
  if (!res.ok) throw new Error('SmartThings fetch failed')
  return res.json()
}

async function sendCommand(deviceId, command, value) {
  const res = await fetch('/api/smartthings/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId, command, value }),
  })
  if (!res.ok) throw new Error('Command failed')
}

const TYPE_ICONS = {
  light:  <Lightbulb className="w-4 h-4" />,
  dimmer: <Lightbulb className="w-4 h-4" />,
  switch: <Zap className="w-4 h-4" />,
  sensor: <Thermometer className="w-4 h-4" />,
  motion: <Wind className="w-4 h-4" />,
  contact:<DoorOpen className="w-4 h-4" />,
  other:  <Radio className="w-4 h-4" />,
}

function Toggle({ on, loading, onToggle }) {
  return (
    <button
      onClick={onToggle}
      disabled={loading}
      className={`relative flex-shrink-0 w-10 h-5 rounded-full transition-colors ${on ? 'bg-blue-500' : 'bg-white/20'} disabled:opacity-50`}
    >
      {loading
        ? <Loader className="w-3 h-3 text-white absolute top-1 left-1 animate-spin" />
        : <span className={`absolute top-[2px] w-4 h-4 rounded-full bg-white shadow transition-all duration-200 ${on ? 'left-[22px]' : 'left-[2px]'}`} />
      }
    </button>
  )
}

export function SmartThingsWidget() {
  const { data, isLoading, error } = usePolling(useCallback(fetchDevices, []), 30000)
  const [pending, setPending] = useState({})
  const [localState, setLocalState] = useState({}) // optimistic UI

  async function toggle(device) {
    const isOn = localState[device.id] ?? device.status.sw === 'on'
    const command = isOn ? 'off' : 'on'
    setPending(p => ({ ...p, [device.id]: true }))
    setLocalState(s => ({ ...s, [device.id]: !isOn }))
    try {
      await sendCommand(device.id, command)
    } catch {
      // revert on error
      setLocalState(s => ({ ...s, [device.id]: isOn }))
    } finally {
      setPending(p => { const n = { ...p }; delete n[device.id]; return n })
    }
  }

  const devices = Array.isArray(data) ? data : []
  const switchable = devices.filter(d => ['switch', 'light', 'dimmer'].includes(d.type))
  const sensors = devices.filter(d => ['sensor', 'motion', 'contact'].includes(d.type))

  return (
    <GlassCard className="col-span-12 xl:col-span-8">
      <div className="flex items-center gap-2 mb-4">
        <Zap className="w-5 h-5 text-yellow-400" />
        <h2 className="font-semibold text-white">SmartThings</h2>
        {data && <span className="text-white/40 text-xs">{devices.length} devices</span>}
      </div>

      {isLoading && <Skeleton />}
      {error && <p className="text-red-400 text-sm">Error: {error}</p>}

      {data && !error && devices.length === 0 && (
        <p className="text-white/40 text-sm">No devices found</p>
      )}

      {data && !error && devices.length > 0 && (
        <div className="space-y-5">
          {/* Switches & Lights */}
          {switchable.length > 0 && (
            <div>
              <p className="text-xs text-white/40 mb-2">Switches & Lights</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {switchable.map(device => {
                  const isOn = localState[device.id] ?? device.status.sw === 'on'
                  return (
                    <div key={device.id} className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2.5">
                      <span className={isOn ? 'text-yellow-400' : 'text-white/30'}>
                        {TYPE_ICONS[device.type]}
                      </span>
                      <span className="flex-1 text-sm text-white/80 truncate">{device.name}</span>
                      {device.status.level != null && (
                        <span className="text-xs text-white/30">{device.status.level}%</span>
                      )}
                      <Toggle
                        on={isOn}
                        loading={!!pending[device.id]}
                        onToggle={() => toggle(device)}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Sensors */}
          {sensors.length > 0 && (
            <div>
              <p className="text-xs text-white/40 mb-2">Sensors</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {sensors.map(device => (
                  <div key={device.id} className="bg-white/5 rounded-xl p-3">
                    <div className="flex items-center gap-1.5 text-white/50 mb-1">
                      {TYPE_ICONS[device.type]}
                      <span className="text-xs truncate">{device.name}</span>
                    </div>
                    <SensorValue device={device} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </GlassCard>
  )
}

function SensorValue({ device }) {
  const { temp, humidity, motion, contact } = device.status
  if (temp != null) return (
    <p className="text-lg font-bold text-white">{temp}°<span className="text-xs text-white/40 ml-0.5">C</span>
      {humidity != null && <span className="text-sm font-normal text-blue-400 ml-2">{humidity}%</span>}
    </p>
  )
  if (motion != null) return (
    <p className={`text-sm font-medium ${motion === 'active' ? 'text-yellow-400' : 'text-white/40'}`}>
      {motion === 'active' ? 'Motion' : 'Clear'}
    </p>
  )
  if (contact != null) return (
    <p className={`text-sm font-medium ${contact === 'open' ? 'text-red-400' : 'text-green-400'}`}>
      {contact === 'open' ? 'Open' : 'Closed'}
    </p>
  )
  return <p className="text-xs text-white/30">No data</p>
}

function Skeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      {[1,2,3,4].map(i => <div key={i} className="h-11 bg-white/10 rounded-xl" />)}
    </div>
  )
}
