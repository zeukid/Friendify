import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

const API = 'http://127.0.0.1:5000'

export default function NavBar() {
  const loc = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  // close menu on outside click
  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function handleLogout() {
    localStorage.removeItem('ff_token')
    localStorage.removeItem('ff_uid')
    localStorage.removeItem('ff_user')
    navigate('/login')
  }

  async function handleDisconnect() {
    const uid = localStorage.getItem('ff_uid') || ''
    if (!uid) return handleLogout()
    const ok = window.confirm(
      'This will delete all your data from Friendify and disconnect your Spotify account. Continue?'
    )
    if (!ok) return
    try {
      await fetch(`${API}/api/me?uid=${uid}`, { method: 'DELETE', credentials: 'include' })
    } catch {
      // still log out locally even if the API call fails
    }
    handleLogout()
  }

  const user = JSON.parse(localStorage.getItem('ff_user') || '{}')
  const avatar = user.avatar || ''
  const displayName = user.name || 'User'

  const tabs = [
    { label: 'Listen', to: '/listen' },
    { label: 'Chat', to: '/chat' },
  ]

  const menuItems = [
    { label: 'Change Playlist', to: '/my-playlist', icon: '📀' },
    { label: 'Create a Jam', to: '/create-jam', icon: '🎵' },
  ]

  return (
    <header className="sticky top-0 z-30 bg-[#1e0a3c]">
      <div className="w-full px-6 h-12 flex items-center">
        {/* logo */}
        <Link to="/listen" className="flex items-center gap-2 shrink-0">
          <span className="text-2xl text-white">♫</span>
          <span className="text-white text-lg font-semibold">Friendify</span>
        </Link>

        {/* centre nav links */}
        <nav className="flex-1 flex items-center justify-center gap-8">
          {tabs.map((t) => {
            const active = loc.pathname === t.to
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`text-lg font-bold tracking-wide transition-colors ${
                  active
                    ? 'text-[#1db954]'
                    : 'text-white hover:text-[#1db954]'
                }`}
              >
                {t.label}
              </Link>
            )
          })}
        </nav>

        {/* profile button + dropdown */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 transition rounded-full pl-1 pr-3 py-1"
          >
            {avatar ? (
              <img src={avatar} alt="avatar" className="h-7 w-7 rounded-full object-cover" />
            ) : (
              <div className="h-7 w-7 rounded-full bg-[#1db954] flex items-center justify-center text-xs font-bold text-black">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-white text-sm font-medium max-w-[100px] truncate">{displayName}</span>
            <svg
              className={`w-3.5 h-3.5 text-white/70 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#2a1052] border border-white/10 shadow-2xl shadow-black/40 py-1 text-sm">
              {menuItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-white/90 hover:bg-white/10 transition"
                >
                  <span>{item.icon}</span>
                  {item.label}
                </Link>
              ))}
              <div className="border-t border-white/10 my-1" />
              <button
                onClick={() => { setMenuOpen(false); handleDisconnect() }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-red-300 hover:bg-white/10 transition"
              >
                <span>🔌</span>
                Disconnect Spotify
              </button>
              <button
                onClick={() => { setMenuOpen(false); handleLogout() }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-white/60 hover:bg-white/10 transition"
              >
                <span>🚪</span>
                Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
