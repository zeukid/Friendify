import { useState, useRef, useEffect } from 'react'

function Bubble({ msg, isMe }) {
  const formatTime = (timestamp) => {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
          isMe
            ? 'bg-emerald-500/80 text-black rounded-br-md'
            : 'bg-white/10 border border-white/10 rounded-bl-md'
        }`}
      >
        {!isMe && (
          <p className="text-[10px] font-semibold text-white/50 mb-0.5">{msg.sender_name || 'Unknown'}</p>
        )}
        <p>{msg.content}</p>
        <p className="text-[10px] text-white/30 mt-1">{formatTime(msg.created_at)}</p>
      </div>
    </div>
  )
}

function JamInbox({ jams, onSelectJam, loading, error }) {
  return (
    <div className="max-w-lg mx-auto px-4 flex flex-col h-[calc(100vh-10rem)]">
      <h2 className="text-xl font-semibold mb-4">Messages</h2>

      {error && (
        <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-2 rounded mb-4 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/50">Loading jams...</p>
        </div>
      ) : jams.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/30 text-center">No jams yet. Swipe right on playlists to start chatting!</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin scrollbar-thumb-white/10">
          {jams.map((jam) => (
            <button
              key={jam.jam_id}
              onClick={() => onSelectJam(jam.jam_id)}
              className="w-full flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 hover:border-emerald-400/30 transition-all text-left"
            >
              {jam.playlist_image && (
                <img
                  src={jam.playlist_image}
                  alt={jam.playlist_name}
                  className="w-12 h-12 rounded object-cover flex-shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-white truncate">{jam.playlist_name}</p>
                <p className="text-xs text-white/50 truncate">
                  {jam.participant_count} {jam.participant_count === 1 ? 'member' : 'members'}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ChatView({ jam, messages, onBack, input, setInput, onSend, loading, error, sending, currentUserId }) {
  const bottom = useRef(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="max-w-lg mx-auto px-4 flex flex-col h-[calc(100vh-10rem)]">
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-white/10">
        <button
          onClick={onBack}
          className="text-emerald-400 hover:text-emerald-300 font-semibold text-sm"
        >
          ← Back
        </button>
        {jam.playlist_image && (
          <img
            src={jam.playlist_image}
            alt={jam.playlist_name}
            className="w-10 h-10 rounded object-cover"
          />
        )}
        <div className="flex-1">
          <h2 className="text-lg font-semibold">{jam.playlist_name}</h2>
          <p className="text-xs text-white/50">{jam.participant_count} members</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-2 rounded mb-4 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/50">Loading messages...</p>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-white/10">
            {messages.length === 0 ? (
              <p className="text-white/30 text-center text-sm mt-8">No messages yet. Start the conversation!</p>
            ) : (
              messages.map((m) => (
                <Bubble key={m.id} msg={m} isMe={m.sender_id === currentUserId} />
              ))
            )}
            <div ref={bottom} />
          </div>

          <form onSubmit={onSend} className="mt-4 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Say something…"
              disabled={sending || !currentUserId}
              className="flex-1 rounded-full bg-white/10 border border-white/10 px-4 py-2.5 text-sm placeholder:text-white/30 focus:outline-none focus:border-emerald-400/50 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={sending || !currentUserId}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300 text-black font-semibold text-sm disabled:opacity-50"
            >
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
        </>
      )}
    </div>
  )
}

export default function Chat() {
  const [view, setView] = useState('inbox')
  const [jams, setJams] = useState([])
  const [selectedJam, setSelectedJam] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)

  const currentUserId = localStorage.getItem('userId') || localStorage.getItem('uid')

  useEffect(() => {
    if (view === 'inbox') {
      fetchJams()
    }
  }, [view])

  useEffect(() => {
    if (view === 'chat' && selectedJam) {
      fetchMessages()
    }
  }, [view, selectedJam])

  async function fetchJams() {
    try {
      setLoading(true)
      const response = await fetch(`http://localhost:5000/api/my-jams?uid=${currentUserId}`)
      if (!response.ok) throw new Error('Failed to fetch jams')
      const data = await response.json()
      setJams(data)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function fetchMessages() {
    try {
      setLoading(true)
      const response = await fetch(`http://localhost:5000/api/jams/${selectedJam.jam_id}`)
      if (!response.ok) throw new Error('Failed to fetch messages')
      const data = await response.json()
      setMessages(data.messages || [])
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSend(e) {
    e.preventDefault()
    if (!input.trim() || !currentUserId || !selectedJam) return

    try {
      setSending(true)
      const response = await fetch('http://localhost:5000/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jam_id: selectedJam.jam_id,
          uid: currentUserId,
          content: input,
        }),
      })

      if (!response.ok) throw new Error('Failed to send message')

      const newMessage = await response.json()
      setMessages((m) => [...m, newMessage])
      setInput('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  function handleSelectJam(jamId) {
    const jam = jams.find((j) => j.jam_id === jamId)
    setSelectedJam(jam)
    setView('chat')
  }

  function handleBack() {
    setView('inbox')
    setMessages([])
    setInput('')
  }

  return view === 'inbox' ? (
    <JamInbox jams={jams} onSelectJam={handleSelectJam} loading={loading} error={error} />
  ) : (
    <ChatView
      jam={selectedJam}
      messages={messages}
      onBack={handleBack}
      input={input}
      setInput={setInput}
      onSend={handleSend}
      loading={loading}
      error={error}
      sending={sending}
      currentUserId={currentUserId}
    />
  )
}
