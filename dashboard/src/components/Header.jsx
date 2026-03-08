'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'

export function Header() {
  const [time, setTime] = useState(null)
  const router = useRouter()

  useEffect(() => {
    setTime(new Date())
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="mb-6 flex items-center justify-between gap-3">
      {/* Title */}
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-bold gradient-text tracking-tight">Son of Anton</h1>
        <p className="text-white/30 text-xs sm:text-sm mt-0.5 tracking-widest uppercase hidden sm:block">
          Homelab Dashboard
        </p>
      </div>

      {/* Clock + logout */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {time && (
          <div className="text-right">
            {/* Mobile: HH:MM only. Desktop: HH:MM:SS */}
            <p className="font-mono font-light text-white/90 tabular-nums text-lg sm:text-2xl">
              <span>
                {time.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="hidden sm:inline text-white/50">
                :{String(time.getSeconds()).padStart(2, '0')}
              </span>
            </p>
            <p className="text-xs text-white/30 mt-0.5 hidden sm:block">
              {time.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <p className="text-xs text-white/30 mt-0.5 sm:hidden">
              {time.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
            </p>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="p-2.5 rounded-xl bg-white/5 active:bg-white/15 hover:bg-white/10 border border-white/10 text-white/40 hover:text-white/80 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  )
}
