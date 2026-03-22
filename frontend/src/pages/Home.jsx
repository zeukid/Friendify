import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

function JamCard({ jam, onJoin }) {
  return (
    <div className="group relative min-w-[260px] sm:min-w-[320px] lg:min-w-[340px] snap-center">
      <div className="absolute inset-0 rounded-2xl bg-white/10 blur-xl opacity-0 group-hover:opacity-100 transition" />
      <div
        className="relative h-full rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/0 shadow-xl shadow-emerald-600/10"
        style={{ backgroundImage: jam.gradient }}
      >
        <div className="p-4 flex items-center justify-between">
          <span className="text-xs uppercase tracking-[0.2em] text-white/70">Now playing</span>
          <span className="px-3 py-1 rounded-full text-xs bg-black/30 border border-white/10 text-emerald-100">{jam.listeners} live</span>
        </div>

        <div className="px-4 pb-4 flex gap-4 items-center">
          <div className="h-14 w-14 rounded-xl bg-black/30 border border-white/10 flex items-center justify-center text-2xl">
            {jam.cover}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white/70">{jam.host}</p>
            <h3 className="text-xl font-semibold truncate">{jam.title}</h3>
            <div className="mt-2 flex items-center gap-1 text-xs text-white/60">
              {jam.tags.map((tag) => (
                <span key={tag} className="px-2 py-1 rounded-full bg-black/30 border border-white/10">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="grid grid-cols-12 gap-1 h-14 rounded-xl bg-black/30 border border-white/5 px-2 items-end">
            {jam.waveform.map((h, idx) => (
              <span key={idx} className="w-full bg-gradient-to-t from-emerald-500/70 to-cyan-300/80 rounded-t" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>

        <div className="px-4 pb-4 flex items-center justify-between">
          <div className="text-sm text-white/70">{jam.mood} · {jam.energy}% vibe</div>
          <button
            onClick={() => onJoin(jam)}
            className="relative overflow-hidden px-4 py-2 rounded-full text-sm font-semibold text-black bg-gradient-to-r from-emerald-400 via-cyan-300 to-indigo-300 shadow-lg shadow-emerald-500/25"
          >
            Join Jam
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const [jams, setJams] = useState([])

  const palette = useMemo(
    () => [
      'radial-gradient(circle at 10% 20%, rgba(16,185,129,0.35), transparent 45%), radial-gradient(circle at 80% 0%, rgba(99,102,241,0.35), transparent 35%)',
      'radial-gradient(circle at 20% 40%, rgba(236,72,153,0.35), transparent 40%), radial-gradient(circle at 80% 60%, rgba(59,130,246,0.35), transparent 35%)',
      'radial-gradient(circle at 20% 0%, rgba(45,212,191,0.35), transparent 40%), radial-gradient(circle at 90% 40%, rgba(236,72,153,0.30), transparent 40%)',
      'radial-gradient(circle at 10% 30%, rgba(251,191,36,0.30), transparent 40%), radial-gradient(circle at 90% 10%, rgba(16,185,129,0.35), transparent 40%)',
      'radial-gradient(circle at 15% 40%, rgba(56,189,248,0.35), transparent 40%), radial-gradient(circle at 80% 20%, rgba(139,92,246,0.30), transparent 40%)',
    ],
    [],
  )

  useEffect(() => {
    const tags = ['House', 'Indie', 'Focus', 'Party', 'Chill', 'Throwback', 'Lo-fi']
    const sample = new Array(8).fill(0).map((_, i) => ({
      id: `jam-${i + 1}`,
      title: `Neon Track ${i + 1}`,
      host: `User_${i + 1}`,
      cover: '♪',
      gradient: palette[i % palette.length],
      listeners: 12 + i,
      mood: ['Chill', 'Upbeat', 'Late night', 'Groove'][i % 4],
      energy: 60 + i * 4,
      tags: [tags[i % tags.length], tags[(i + 2) % tags.length]],
      waveform: Array.from({ length: 12 }, () => 30 + Math.floor(Math.random() * 60)),
    }))
    setJams(sample)
  }, [palette])

  function handleJoin(jam) {
    navigate(`/chat/${jam.id}`)
  }

  return (
    <section className="space-y-10" id="live-jams">
      <div className="grid lg:grid-cols-[1.05fr_1.2fr] gap-10 items-start">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm text-white/80">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Live rooms updating in real-time
          </div>
          <div className="space-y-3">
            <h1 className="text-4xl sm:text-5xl font-semibold leading-tight">
              Swipe into <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-cyan-300 to-indigo-300">live jams</span>
              , discover who&apos;s vibing now.
            </h1>
            <p className="text-white/70 max-w-xl">
              Tap a card to hop into a listening room. Quick swipes, instant vibes—no setup needed. Your friends, your taste, synced.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm text-white/80">
            <div className="px-4 py-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-2xl font-semibold">{jams.length}</div>
              <div className="text-white/60">Live rooms</div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-2xl font-semibold">~3m</div>
              <div className="text-white/60">Avg. track sync</div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-2xl font-semibold">Hi-fi</div>
              <div className="text-white/60">Seamless join</div>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-0 rounded-[28px] bg-white/5 border border-white/10 blur-3xl" />
          <div className="relative overflow-x-auto flex gap-5 snap-x snap-mandatory pb-4 px-1">
            {jams.map((j) => (
              <JamCard key={j.id} jam={j} onJoin={handleJoin} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
