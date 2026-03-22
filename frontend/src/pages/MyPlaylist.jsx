import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const API = 'http://127.0.0.1:5000'

export default function MyPlaylist() {
  const navigate = useNavigate()
  const [playlists, setPlaylists] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState('')
  const [saving, setSaving] = useState(false)
  const [currentPlaylist, setCurrentPlaylist] = useState('')

  const uid = localStorage.getItem('ff_uid') || ''

  const fetchPlaylists = useCallback(async () => {
    setLoading(true)
    try {
      // Fetch user's current selection
      const meRes = await fetch(`${API}/api/me?uid=${uid}`, { credentials: 'include' })
      if (meRes.ok) {
        const me = await meRes.json()
        setCurrentPlaylist(me.selected_playlist_id || '')
        setSelectedId(me.selected_playlist_id || '')
      }

      // Fetch all user's Spotify playlists
      const res = await fetch(`${API}/api/my-playlists?uid=${uid}`, { credentials: 'include' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setPlaylists(data)
    } catch (err) {
      console.error('Failed to fetch playlists:', err)
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    fetchPlaylists()
  }, [fetchPlaylists])

  async function handleSave() {
    if (!selectedId) return
    setSaving(true)
    try {
      const res = await fetch(`${API}/api/select-playlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ uid, playlist_id: selectedId }),
      })
      if (res.ok) {
        setCurrentPlaylist(selectedId)
        navigate('/listen')
      }
    } catch (err) {
      console.error('Failed to save playlist:', err)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="h-10 w-10 rounded-full border-4 border-[#1e0a3c] border-t-transparent animate-spin" />
        <span className="ml-3 text-[#2d1215]">Loading your playlists…</span>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-12">
      <div className="text-center mb-6">
        <span className="text-4xl">📀</span>
        <h1 className="text-2xl font-bold text-[#2d1215] mt-2">Pick Your Playlist</h1>
        <p className="text-sm text-[#2d1215]/60 mt-1">
          Choose a playlist to showcase on the swipe deck.
          Other users will discover your music taste!
        </p>
      </div>

      {playlists.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-[#2d1215]/60">No playlists found on your Spotify account.</p>
          <p className="text-sm text-[#2d1215]/40 mt-1">Create a playlist on Spotify first, then come back.</p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {playlists.map((pl) => {
              const isSelected = selectedId === pl.id
              const isCurrent  = currentPlaylist === pl.id
              return (
                <button
                  key={pl.id}
                  onClick={() => setSelectedId(pl.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl transition border-2 text-left ${
                    isSelected
                      ? 'border-[#1db954] bg-[#1db954]/10'
                      : 'border-transparent bg-white/60 hover:bg-white/80'
                  }`}
                >
                  {pl.image ? (
                    <img
                      src={pl.image}
                      alt={pl.name}
                      className="h-14 w-14 rounded-xl object-cover shrink-0"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-rose-200 flex items-center justify-center text-2xl shrink-0">
                      🎵
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[#2d1215] truncate">{pl.name}</p>
                    <p className="text-xs text-[#2d1215]/50">{pl.tracks_total} tracks</p>
                  </div>
                  {isCurrent && (
                    <span className="text-xs bg-[#1db954]/20 text-[#1db954] font-semibold px-2 py-1 rounded-full shrink-0">
                      Current
                    </span>
                  )}
                  {isSelected && (
                    <span className="text-[#1db954] text-xl shrink-0">✓</span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="sticky bottom-4 mt-6">
            <button
              onClick={handleSave}
              disabled={!selectedId || saving}
              className={`w-full py-3 rounded-full font-semibold text-sm shadow-lg transition ${
                selectedId
                  ? 'bg-[#1db954] text-black hover:brightness-110 shadow-emerald-500/20'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {saving ? 'Saving…' : selectedId === currentPlaylist && currentPlaylist ? 'Keep Current Playlist' : 'Set as My Playlist'}
            </button>
          </div>
        </>
      )}

      {/* Spotify attribution — required by Branding Guidelines */}
      <p className="text-center text-[10px] text-[#2d1215]/30 mt-8">
        Playlist data provided by Spotify. Friendify is not affiliated with Spotify AB.
      </p>
    </div>
  )
}
