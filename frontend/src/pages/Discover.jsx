import React from 'react'

const SampleCard = ({ title, artist }) => (
  <div className="bg-gradient-to-br from-gray-800/60 to-gray-800/30 border border-gray-700 rounded-lg p-4">
    <div className="flex items-center gap-4">
      <div className="w-16 h-16 bg-gray-700 rounded-md" />
      <div>
        <div className="text-sm text-gray-300">{artist}</div>
        <div className="font-semibold text-lg">{title}</div>
      </div>
    </div>
    <div className="mt-3 h-10 bg-gray-700 rounded-md" />
    <div className="mt-3 flex justify-end">
      <button className="bg-emerald-500 text-black px-3 py-1 rounded">Like</button>
    </div>
  </div>
)

export default function Discover() {
  const items = new Array(8).fill(0).map((_, i) => ({
    id: i,
    title: `Song ${i + 1}`,
    artist: `Artist ${i + 1}`,
  }))

  return (
    <section>
      <h2 className="text-3xl font-bold mb-6">What your friends are listening to</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {items.map((it) => (
          <SampleCard key={it.id} title={it.title} artist={it.artist} />
        ))}
      </div>

      <h3 className="text-2xl font-semibold mt-10 mb-4">Recently Liked</h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {items.slice(0, 4).map((it) => (
          <div key={it.id} className="bg-gray-800 rounded-md h-36" />
        ))}
      </div>
    </section>
  )
}
