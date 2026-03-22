import { useState, useRef, useEffect } from 'react'

const PLACEHOLDER_MESSAGES = [
  { id: 1, author: 'User_1', text: 'Hey! Loved your playlist 🔥' },
  { id: 2, author: 'User_2', text: "Thanks! Check out track 3, it's a vibe." },
  { id: 3, author: 'User_3', text: 'Anyone else into lo-fi lately?' },
]

function Bubble({ msg, isMe }) {
  return (
    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
          isMe
            ? 'bg-emerald-500/80 text-black rounded-br-md'
            : 'bg-white/10 border border-white/10 rounded-bl-md'
        }`}
      >
        {!isMe && <p className="text-[10px] font-semibold text-white/50 mb-0.5">{msg.author}</p>}
        {msg.text}
      </div>
    </div>
  )
}

export default function Chat() {
  const [messages, setMessages] = useState(PLACEHOLDER_MESSAGES)
  const [input, setInput] = useState('')
  const bottom = useRef(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleSend(e) {
    e.preventDefault()
    if (!input.trim()) return
    setMessages((m) => [...m, { id: Date.now(), author: 'You', text: input }])
    setInput('')
  }

  return (
    <div className="max-w-lg mx-auto px-4 flex flex-col h-[calc(100vh-10rem)]">
      <h2 className="text-xl font-semibold mb-4">Chat</h2>

      {/* messages area */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-white/10">
        {messages.map((m) => (
          <Bubble key={m.id} msg={m} isMe={m.author === 'You'} />
        ))}
        <div ref={bottom} />
      </div>

      {/* compose bar */}
      <form onSubmit={handleSend} className="mt-4 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Say something…"
          className="flex-1 rounded-full bg-white/10 border border-white/10 px-4 py-2.5 text-sm placeholder:text-white/30 focus:outline-none focus:border-emerald-400/50"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300 text-black font-semibold text-sm"
        >
          Send
        </button>
      </form>
    </div>
  )
}
