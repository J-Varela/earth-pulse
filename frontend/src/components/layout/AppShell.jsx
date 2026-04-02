export default function AppShell({ children, leftPanel, rightPanel }) {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 text-white">
      <div className="absolute inset-0">{children}</div>

      <div className="pointer-events-none absolute inset-0">
        <div className="flex h-full w-full justify-between p-4">
          <div className="pointer-events-auto w-[320px] max-w-[32vw]">
            {leftPanel}
          </div>

          <div className="pointer-events-auto w-[360px] max-w-[35vw]">
            {rightPanel}
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute left-1/2 top-6 -translate-x-1/2 rounded-full border border-white/10 bg-black/30 px-5 py-2 text-sm tracking-[0.2em] text-cyan-200 backdrop-blur-md">
        EARTHPULSE
      </div>

      <div className="pointer-events-none absolute bottom-10 left-1/2 max-w-2xl -translate-x-1/2 text-center">
        <h1 className="text-3xl font-semibold tracking-wide text-white/95">
          Earth breathing in real time
        </h1>
        <p className="mt-2 text-sm text-white/60">
          Live seismic activity rendered on a living globe
        </p>
      </div>
    </div>
  )
}