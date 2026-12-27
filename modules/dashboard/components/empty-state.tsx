import React from 'react'

function EmptyState() {
  return (
    <>
    <div className="flex flex-col items-center justify-center h-full">
      <div className="flex flex-col items-center justify-center">
        <div className="text-center text-muted-foreground py-4 w-full">
          <h1 className="text-6xl md:text-8xl font-bold tracking-tight text-white">
            No Playgrounds Yet!
          </h1>
          <p className="mt-6 text-lg text-white/70">
            Create a new playground to get started.
          </p>
        </div>
      </div>
    </div>
    </>
  )
}

export default EmptyState