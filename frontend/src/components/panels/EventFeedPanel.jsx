function formatTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function stormBadgeColor(category, stormType) {
  if (category >= 5) return 'bg-violet-900/50 text-violet-200'
  if (category >= 4) return 'bg-red-900/50 text-red-200'
  if (category >= 3) return 'bg-orange-900/50 text-orange-200'
  if (category >= 2) return 'bg-amber-900/50 text-amber-200'
  if (category >= 1) return 'bg-yellow-900/50 text-yellow-200'
  const t = (stormType || '').toLowerCase()
  if (t.includes('tropical storm') || t.includes('typhoon') || t.includes('cyclone'))
    return 'bg-sky-900/50 text-sky-200'
  return 'bg-slate-700/50 text-slate-300'
}

function stormLabel(category, stormType) {
  if (category) return `Cat ${category}`
  const t = (stormType || '').split(' ')[0]
  return t || 'Storm'
}

function SectionHead({ label, color }) {
  return (
    <h2 className={`mb-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] ${color}`}>
      {label}
    </h2>
  )
}

function EmptyRow({ text }) {
  return (
    <div className="rounded-lg border border-white/8 bg-white/4 px-3 py-2 text-xs text-white/40">
      {text}
    </div>
  )
}

export default function EventFeedPanel({ events, volcanicEvents = [], stormEvents = [], onFocusEvent }) {
  const rowBase = 'flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors cursor-pointer select-none'

  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-3 shadow-2xl backdrop-blur-md flex flex-col gap-3">

      {/* ── Earthquakes ── */}
      <div>
        <SectionHead label="Recent Earthquakes" color="text-orange-200" />
        <div className="space-y-1">
          {events.length === 0 ? (
            <EmptyRow text="Waiting for live seismic events…" />
          ) : (
            events.slice(0, 8).map((event) => (
              <div
                key={event.usgs_id || event.id}
                onClick={() => onFocusEvent?.(event)}
                className={`${rowBase} border-white/8 bg-white/5 hover:bg-orange-900/20 hover:border-orange-800/40`}
              >
                <span className="w-10 flex-shrink-0 text-xs font-bold text-orange-300">
                  M {Number(event.magnitude ?? 0).toFixed(1)}
                </span>
                <span className="flex-1 truncate text-xs text-white/80">
                  {event.place || 'Unknown location'}
                </span>
                <span className="flex-shrink-0 text-[10px] text-white/35">
                  {formatTime(event.time)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="border-t border-white/5" />

      {/* ── Storms ── */}
      <div>
        <SectionHead label="Active Storms" color="text-sky-300" />
        <div className="space-y-1">
          {stormEvents.length === 0 ? (
            <EmptyRow text="No active tropical cyclones tracked." />
          ) : (
            stormEvents.slice(0, 5).map((event) => (
              <div
                key={event.storm_id ?? event.id}
                onClick={() => onFocusEvent?.(event)}
                className={`${rowBase} border-sky-900/25 bg-sky-950/15 hover:bg-sky-900/25 hover:border-sky-700/40`}
              >
                <span className="text-xs">🌀</span>
                <span className="flex-1 truncate text-xs font-medium text-sky-200">
                  {event.name}
                </span>
                {event.wind_speed != null && (
                  <span className="flex-shrink-0 text-[10px] text-white/40">
                    {Math.round(event.wind_speed)} kt
                  </span>
                )}
                <span
                  className={`flex-shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${stormBadgeColor(event.category, event.storm_type)}`}
                >
                  {stormLabel(event.category, event.storm_type)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="border-t border-white/5" />

      {/* ── Volcanic ── */}
      <div>
        <SectionHead label="Volcanic Activity" color="text-red-300" />
        <div className="space-y-1">
          {volcanicEvents.length === 0 ? (
            <EmptyRow text="Waiting for volcanic events…" />
          ) : (
            volcanicEvents.slice(0, 5).map((event) => (
              <div
                key={event.id}
                onClick={() => onFocusEvent?.(event)}
                className={`${rowBase} border-red-900/25 bg-red-950/15 hover:bg-red-900/25 hover:border-red-700/40`}
              >
                <span className="flex-1 truncate text-xs font-medium text-red-300">
                  {event.volcano_name}
                </span>
                <span className="flex-shrink-0 truncate text-[10px] text-white/40 max-w-[90px]">
                  {event.activity_type || '—'}
                </span>
                {event.alert_level && (
                  <span className="flex-shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium bg-red-900/50 text-red-200">
                    {event.alert_level}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  )
}