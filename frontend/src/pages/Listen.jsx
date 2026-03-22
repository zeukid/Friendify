import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useTransform, animate } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

const API = 'http://127.0.0.1:5000'

/* ───── single swipe card ───── */
function SwipeCard({ card, onSwipe, isFront }) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-300, 0, 300], [-14, 0, 14])
  const likeOpacity = useTransform(x, [0, 100], [0, 1])
  const passOpacity = useTransform(x, [-100, 0], [1, 0])

  function handleDragEnd(_, info) {
    if (Math.abs(info.offset.x) > 120) {
      const dir = info.offset.x > 0 ? 'right' : 'left'
      animate(x, dir === 'right' ? 500 : -500, { duration: 0.3 })
      setTimeout(() => onSwipe(dir), 300)
    } else {
      animate(x, 0, { type: 'spring', stiffness: 500, damping: 30 })
    }
  }

  return (
    <motion.div
      className="absolute inset-0 cursor-grab active:cursor-grabbing touch-none"
      style={{ x, rotate, zIndex: isFront ? 10 : 1 }}
      drag={isFront ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
    >
      <div className="h-full rounded-3xl overflow-hidden bg-[#fff0f1] shadow-xl shadow-rose-300/30 flex flex-col">
        {/* Square playlist cover */}
        <div className="relative w-full aspect-square">
          {card.playlist_image ? (
            <img
              src={card.playlist_image}
              alt={card.playlist_name}
              className="h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="h-full w-full bg-rose-200 flex items-center justify-center text-6xl">🎵</div>
          )}

          {/* real Spotify avatar pinned to bottom-left */}
          {card.avatar && (
            <img
              src={card.avatar}
              alt={card.display_name}
              className="absolute bottom-3 left-3 h-9 w-9 rounded-full border-2 border-white object-cover shadow-md"
              draggable={false}
            />
          )}

          {/* LIKE / NOPE labels */}
          <motion.div
            style={{ opacity: likeOpacity }}
            className="absolute top-6 left-5 px-4 py-2 rounded-xl border-4 border-emerald-400 text-emerald-400 font-extrabold text-2xl rotate-[-12deg] bg-white/20 backdrop-blur-sm"
          >
            LIKE
          </motion.div>
          <motion.div
            style={{ opacity: passOpacity }}
            className="absolute top-6 right-5 px-4 py-2 rounded-xl border-4 border-rose-500 text-rose-500 font-extrabold text-2xl rotate-[12deg] bg-white/20 backdrop-blur-sm"
          >
            NOPE
          </motion.div>
        </div>

        {/* info strip */}
        <div className="flex-1 flex flex-col justify-center px-5 py-4">
          <h3 className="text-lg font-bold text-[#2d1215] truncate">{card.playlist_name}</h3>
          <p className="text-sm text-rose-400 mt-0.5 truncate">— {card.display_name}</p>
          {card.tracks_total > 0 && (
            <p className="text-xs text-[#2d1215]/40 mt-0.5">{card.tracks_total} tracks</p>
          )}

          {/* now playing mini strip */}
          {card.preview_song?.title && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-100/80 px-3 py-2">
              <span className="text-base">♫</span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-[#2d1215] truncate">{card.preview_song.title}</p>
                <p className="text-[11px] text-rose-400 truncate">{card.preview_song.artist}</p>
              </div>
              <div className="flex gap-0.5 items-end h-4">
                {[40, 70, 50, 80, 35].map((h, i) => (
                  <span
                    key={i}
                    className="w-1 bg-rose-400 rounded-full animate-pulse"
                    style={{ height: `${h}%`, animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

/* ───── main listen page ───── */
export default function Listen() {
  const navigate = useNavigate()
  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchCards = useCallback(async () => {
    setLoading(true)
    try {
      const uid = localStorage.getItem('ff_uid') || ''
      console.log('[Listen] Fetching cards for uid:', uid)
      const res = await fetch(`${API}/api/cards?uid=${uid}`, { credentials: 'include' })
      console.log('[Listen] API response status:', res.status, res.statusText)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      console.log('[Listen] Raw JSON from API:', data)
      console.log('[Listen] Type of data:', typeof data, Array.isArray(data) ? 'is array' : 'not array')
      console.log('[Listen] Data length:', Array.isArray(data) ? data.length : 'N/A')
      setCards(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Failed to fetch cards:', err)
      setCards([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Small delay to ensure database has committed
    const timer = setTimeout(() => {
      fetchCards()
    }, 300)
    return () => clearTimeout(timer)
  }, [fetchCards])

  async function handleSwipe(dir) {
    const card = cards[0]
    setCards((prev) => prev.slice(1))

    if (dir === 'right' && card?.spotify_uri) {
      const uid = localStorage.getItem('ff_uid') || ''
      try {
        const res = await fetch(`${API}/api/play`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ uid, spotify_uri: card.spotify_uri }),
        })
        const data = await res.json()
        if (data.open_url) {
          window.open(data.open_url, '_blank')
        }
      } catch {
        const playlistId = card.spotify_uri.split(':').pop()
        window.open(`https://open.spotify.com/playlist/${playlistId}`, '_blank')
      }
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="h-10 w-10 rounded-full border-4 border-[#1e0a3c] border-t-transparent animate-spin" />
        <span className="ml-3 text-[#2d1215]">Loading playlists…</span>
      </div>
    )
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-4 text-center px-4">
        <span className="text-5xl">🎶</span>
        <h2 className="text-2xl font-semibold text-[#2d1215]">No playlists yet</h2>
        <p className="text-rose-400 max-w-xs">
          Other users haven&apos;t picked their playlists yet, or you&apos;re the first one here!
        </p>
        <div className="flex gap-3 mt-2">
          <button
            onClick={() => navigate('/my-playlist')}
            className="px-5 py-2.5 rounded-full bg-[#1db954] text-black font-semibold shadow-lg shadow-emerald-400/20 hover:brightness-110 transition text-sm"
          >
            Pick Your Playlist
          </button>
          <button
            onClick={fetchCards}
            className="px-5 py-2.5 rounded-full border-2 border-rose-300 text-rose-500 font-semibold hover:bg-rose-50 transition text-sm"
          >
            Refresh
          </button>
        </div>
        {/* Spotify attribution */}
        <p className="text-[10px] text-[#2d1215]/30 mt-6">
          Content provided by Spotify. Not affiliated with Spotify AB.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-[400px] mx-auto px-4 pt-4">
      {/* card stack */}
      <div className="relative h-[540px] sm:h-[580px]">
        {cards
          .slice(0, 3)
          .reverse()
          .map((c, i, arr) => (
            <SwipeCard key={c.id} card={c} isFront={i === arr.length - 1} onSwipe={handleSwipe} />
          ))}
      </div>

      {/* action buttons */}
      <div className="flex justify-center gap-8 mt-6">
        <button
          onClick={() => handleSwipe('left')}
          className="h-16 w-16 rounded-full border-2 border-rose-300 text-rose-500 text-2xl flex items-center justify-center hover:bg-rose-100 transition shadow-sm"
          aria-label="Pass"
        >
          ✕
        </button>
        <button
          onClick={() => handleSwipe('right')}
          className="h-16 w-16 rounded-full border-2 border-emerald-300 text-emerald-500 text-2xl flex items-center justify-center hover:bg-emerald-50 transition shadow-sm"
          aria-label="Like"
        >
          ♥
        </button>
      </div>

      {/* Spotify attribution */}
      <p className="text-center text-[10px] text-[#2d1215]/30 mt-6">
        Playlist data provided by Spotify. Not affiliated with Spotify AB.
      </p>
    </div>
  )
}
