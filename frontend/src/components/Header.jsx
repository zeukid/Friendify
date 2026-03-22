import { Link, useNavigate } from 'react-router-dom'

export default function Header() {
  const navigate = useNavigate()
  const token = localStorage.getItem('ff_token')

  function handleLogout() {
    localStorage.removeItem('ff_token')
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 backdrop-blur bg-black/30 border-b border-white/5">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-2xl font-semibold bg-clip-text text-transparent bg-gradient-to-r from-emerald-300 via-cyan-300 to-indigo-300">
            Friendify
          </Link>
          <span className="px-2 py-1 text-xs rounded-full bg-white/10 text-emerald-200 border border-white/10">Live beta</span>
        </div>
        <div className="flex items-center gap-3">
          {token ? (
            <button
              onClick={handleLogout}
              className="text-sm px-4 py-2 rounded-full bg-white/10 border border-white/10 hover:border-emerald-300/40 hover:bg-white/15 transition"
            >
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              className="text-sm px-4 py-2 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 text-black font-semibold shadow-lg shadow-emerald-500/20"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
