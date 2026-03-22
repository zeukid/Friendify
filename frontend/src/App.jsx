import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useSearchParams, useNavigate } from 'react-router-dom'
import NavBar from './components/NavBar'
import Login from './pages/Login'
import Listen from './pages/Listen'
import Chat from './pages/Chat'
import CreateJam from './pages/CreateJam'
import MyPlaylist from './pages/MyPlaylist'

/* Capture Spotify OAuth redirect params and persist them */
function OAuthLanding({ children }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const uid = params.get('ff_uid')
    const name = params.get('ff_name')
    const avatar = params.get('ff_avatar')
    if (uid) {
      localStorage.setItem('ff_uid', uid)
      localStorage.setItem('ff_token', uid) // acts as auth flag
      localStorage.setItem('ff_user', JSON.stringify({ name: name || uid, avatar: avatar || '' }))
      // Clean the URL query string, stay on current path
      navigate(window.location.pathname, { replace: true })
    }
  }, [params, navigate])

  return children
}

function RequireAuth({ children }) {
  const token = localStorage.getItem('ff_token')
  if (!token) return <Navigate to="/login" replace />
  return children
}

function AppLayout({ children }) {
  return (
    <>
      <NavBar />
      <main className="relative pt-4 pb-8">{children}</main>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen text-[#2d1215] relative overflow-hidden bg-[#fde8ea]">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <OAuthLanding>
                <Navigate to="/login" replace />
              </OAuthLanding>
            }
          />
          <Route
            path="/listen"
            element={
              <OAuthLanding>
                <RequireAuth>
                  <AppLayout><Listen /></AppLayout>
                </RequireAuth>
              </OAuthLanding>
            }
          />
          <Route
            path="/chat"
            element={
              <RequireAuth>
                <AppLayout><Chat /></AppLayout>
              </RequireAuth>
            }
          />
          <Route
            path="/create-jam"
            element={
              <RequireAuth>
                <AppLayout><CreateJam /></AppLayout>
              </RequireAuth>
            }
          />
          <Route
            path="/my-playlist"
            element={
              <OAuthLanding>
                <RequireAuth>
                  <AppLayout><MyPlaylist /></AppLayout>
                </RequireAuth>
              </OAuthLanding>
            }
          />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
