import React from 'react'

const FriendCard = ({ name, track }) => (
  <div className="bg-gradient-to-br from-gray-800/60 to-gray-800/30 border border-gray-700 rounded-lg p-4 flex items-center gap-4">
    <div className="w-12 h-12 bg-gray-700 rounded-full" />
    <div className="flex-1">
      <div className="text-sm text-gray-300">{name} is listening to</div>
      <div className="font-semibold">{track}</div>
    </div>
    <div>
      <button className="bg-emerald-500 text-black px-3 py-1 rounded">Like</button>
    </div>
  </div>
)

export default function Friends() {
  const friends = new Array(9).fill(0).map((_, i) => ({
    id: i,
    name: `Friend_${i + 1}`,
    track: `Track ${i + 1}`,
  }))

  return (
    <section>
      <h2 className="text-3xl font-bold mb-6">Friends</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {friends.map((f) => (
          <FriendCard key={f.id} name={f.name} track={f.track} />
        ))}
      </div>
    </section>
  )
}
