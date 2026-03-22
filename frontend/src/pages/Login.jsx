const API = 'http://127.0.0.1:5000'

export default function Login() {
  function handleSpotifyLogin() {
    window.location.href = `${API}/auth/login`
  }

  return (
    <div className="flex items-center justify-center min-h-screen px-4 bg-[#fde8ea]">
      <div className="w-full max-w-sm text-center space-y-8">
        <h1 className="text-4xl font-semibold text-[#1e0a3c]">
          Friendify
        </h1>
        <p className="text-[#2d1215]/60 text-sm">Swipe, listen, and vibe with friends on Spotify.</p>

        <button
          onClick={handleSpotifyLogin}
          className="w-full py-3 rounded-full bg-[#1DB954] text-black font-semibold text-sm shadow-lg shadow-emerald-500/20 hover:brightness-110 transition"
        >
          Log in with Spotify
        </button>

        <div className="text-[11px] text-[#2d1215]/40 space-y-2">
          <p>Connects to your Spotify account to display your playlists.</p>
          <p>
            By logging in you agree that Friendify may access your public profile,
            playlists, and playback state. You can disconnect at any time from
            the profile menu, which will delete all your data.
          </p>
          <p className="text-[10px] text-[#2d1215]/25 mt-4">
            Friendify uses the Spotify Platform and is not affiliated with,
            endorsed by, or associated with Spotify AB.
            All music content is provided by and remains the property of Spotify
            and its licensors.
          </p>
        </div>
      </div>
    </div>
  )
}
