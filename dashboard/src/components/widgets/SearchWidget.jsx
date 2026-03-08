'use client'

import { useState, useRef } from 'react'
import { GlassCard } from '@/components/shared/GlassCard'
import { Search, Film, Tv, Plus, Check, Loader } from 'lucide-react'

async function search(type, query) {
  const res = await fetch(`/api/${type}/search?q=${encodeURIComponent(query)}`)
  if (!res.ok) throw new Error('Search failed')
  return res.json()
}

async function addItem(type, item) {
  const body = type === 'radarr'
    ? { tmdbId: item.tmdbId, title: item.title, year: item.year }
    : { tvdbId: item.tvdbId, title: item.title, year: item.year }

  const res = await fetch(`/api/${type}/add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error ?? 'Failed to add')
  }
  return res.json()
}

export function SearchWidget() {
  const [mode, setMode] = useState('radarr') // 'radarr' | 'sonarr'
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [added, setAdded] = useState({}) // id -> 'adding'|'done'|'error'
  const [searchError, setSearchError] = useState(null)
  const debounceRef = useRef(null)

  function handleInput(val) {
    setQuery(val)
    clearTimeout(debounceRef.current)
    if (!val.trim()) { setResults([]); return }
    debounceRef.current = setTimeout(async () => {
      setIsSearching(true)
      setSearchError(null)
      try {
        const res = await search(mode, val)
        setResults(Array.isArray(res) ? res : [])
      } catch (err) {
        setSearchError(err.message)
        setResults([])
      } finally {
        setIsSearching(false)
      }
    }, 400)
  }

  function switchMode(m) {
    setMode(m)
    setResults([])
    setQuery('')
    setSearchError(null)
  }

  async function handleAdd(item) {
    const id = item.tmdbId ?? item.tvdbId
    setAdded(a => ({ ...a, [id]: 'adding' }))
    try {
      await addItem(mode, item)
      setAdded(a => ({ ...a, [id]: 'done' }))
    } catch (err) {
      setAdded(a => ({ ...a, [id]: 'error:' + err.message }))
    }
  }

  return (
    <GlassCard className="col-span-12 xl:col-span-4">
      <div className="flex items-center gap-2 mb-4">
        <Search className="w-5 h-5 text-blue-400" />
        <h2 className="font-semibold text-white">Search & Add</h2>
        <div className="ml-auto flex rounded-lg overflow-hidden border border-white/10">
          <button
            onClick={() => switchMode('radarr')}
            className={`px-3 py-1 text-xs flex items-center gap-1 transition-colors ${mode === 'radarr' ? 'bg-yellow-500/20 text-yellow-400' : 'text-white/50 hover:bg-white/5'}`}
          >
            <Film className="w-3 h-3" /> Movies
          </button>
          <button
            onClick={() => switchMode('sonarr')}
            className={`px-3 py-1 text-xs flex items-center gap-1 transition-colors ${mode === 'sonarr' ? 'bg-blue-500/20 text-blue-400' : 'text-white/50 hover:bg-white/5'}`}
          >
            <Tv className="w-3 h-3" /> TV
          </button>
        </div>
      </div>

      <input
        type="text"
        value={query}
        onChange={e => handleInput(e.target.value)}
        placeholder={mode === 'radarr' ? 'Search movies...' : 'Search TV shows...'}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-blue-500/50 mb-3"
      />

      {isSearching && (
        <div className="flex items-center gap-2 text-white/40 text-sm">
          <Loader className="w-4 h-4 animate-spin" /> Searching...
        </div>
      )}

      {searchError && <p className="text-red-400 text-sm">{searchError}</p>}

      {results.length > 0 && (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {results.map(item => {
            const id = item.tmdbId ?? item.tvdbId
            const addState = added[id]
            const alreadyAdded = item.inLibrary || addState === 'done'
            const isAdding = addState === 'adding'
            const isError = addState?.startsWith('error:')

            return (
              <div key={id} className="flex gap-3 bg-white/5 rounded-xl p-2 items-start">
                {item.poster ? (
                  <img src={item.poster} alt="" className="w-10 h-14 object-cover rounded-lg shrink-0" />
                ) : (
                  <div className="w-10 h-14 bg-white/10 rounded-lg shrink-0 flex items-center justify-center">
                    {mode === 'radarr' ? <Film className="w-4 h-4 text-white/30" /> : <Tv className="w-4 h-4 text-white/30" />}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium truncate">{item.title}</p>
                  <p className="text-xs text-white/40">{item.year}{item.seasons ? ` · ${item.seasons} seasons` : ''}</p>
                  {item.overview && <p className="text-xs text-white/30 mt-0.5 line-clamp-2">{item.overview}</p>}
                  {isError && <p className="text-xs text-red-400 mt-1">{addState.replace('error:', '')}</p>}
                </div>
                <button
                  onClick={() => !alreadyAdded && !isAdding && handleAdd(item)}
                  disabled={alreadyAdded || isAdding}
                  className={`shrink-0 p-1.5 rounded-lg transition-colors ${
                    alreadyAdded ? 'bg-green-500/20 text-green-400 cursor-default' :
                    isAdding   ? 'bg-white/5 text-white/30 cursor-wait' :
                    'bg-white/5 hover:bg-blue-500/20 text-white/60 hover:text-blue-400'
                  }`}
                  title={alreadyAdded ? 'Already in library' : 'Add to library'}
                >
                  {alreadyAdded ? <Check className="w-4 h-4" /> :
                   isAdding    ? <Loader className="w-4 h-4 animate-spin" /> :
                                 <Plus className="w-4 h-4" />}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </GlassCard>
  )
}
