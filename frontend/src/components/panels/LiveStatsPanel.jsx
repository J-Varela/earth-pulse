const STATUS_COLOR = {
  connected: 'bg-green-400',
  connecting: 'bg-yellow-400 animate-pulse',
  disconnected: 'bg-red-400',
  error: 'bg-red-500',
  initializing: 'bg-white/40 animate-pulse',
}

function EyeIcon({ open }) {
  return open ? (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className="w-3.5 h-3.5">
      <path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      className="w-3.5 h-3.5">
      <path d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  )
}

function Section({ label, textColor, status, visible, onToggle, children }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${STATUS_COLOR[status] ?? 'bg-white/40'}`} />
        <span className={`flex-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${textColor}`}>
          {label}
        </span>
        <button
          onClick={onToggle}
          title={visible ? 'Hide markers on globe' : 'Show markers on globe'}
          className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
            visible
              ? 'bg-white/10 text-white/70 hover:bg-white/15'
              : 'bg-white/5 text-white/25 hover:bg-white/8'
          }`}
        >
          <EyeIcon open={visible} />
          <span>{visible ? 'on' : 'off'}</span>
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1.5 mb-3">
        {children}
      </div>
    </div>
  )
}

export default function LiveStatsPanel({
  events, connectionStatus,
  volcanicEvents = [], volcanicStatus,
  stormEvents = [], stormStatus,
  visibleLayers = { earthquakes: true, volcanoes: true, storms: true },
  onToggleLayer = () => {},
}) {
  const total = events.length
  const avgMagnitude =
    total > 0
      ? (events.reduce((sum, e) => sum + Number(e.magnitude ?? 0), 0) / total).toFixed(2)
      : '—'
  const strongest =
    total > 0
      ? Math.max(...events.map((e) => Number(e.magnitude ?? 0))).toFixed(1)
      : '—'
  const significant = events.filter((e) => Number(e.magnitude ?? 0) >= 5.0).length
  const activeAlerts = volcanicEvents.filter(
    (e) => e.alert_level && e.alert_level.trim() !== ''
  ).length

  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4 shadow-2xl backdrop-blur-md flex flex-col gap-0">
      <Section
        label="Seismic"
        textColor="text-orange-200"
        status={connectionStatus}
        visible={visibleLayers.earthquakes}
        onToggle={() => onToggleLayer('earthquakes')}
      >
        <Chip label="Events" value={total} color="text-orange-300" />
        <Chip label="Avg Mag" value={avgMagnitude} color="text-orange-300" />
        <Chip label="Strongest" value={strongest !== '—' ? `M ${strongest}` : '—'} color="text-orange-300" />
        <Chip label="≥ M5" value={significant} color="text-orange-300" />
      </Section>

      <div className="border-t border-white/5 mb-3" />

      <Section
        label="Volcanic"
        textColor="text-red-300"
        status={volcanicStatus}
        visible={visibleLayers.volcanoes}
        onToggle={() => onToggleLayer('volcanoes')}
      >
        <Chip label="Events" value={volcanicEvents.length} color="text-red-300" />
        <Chip label="Alerts" value={activeAlerts} color="text-red-300" />
      </Section>

      <div className="border-t border-white/5 mb-3" />

      <Section
        label="Storms"
        textColor="text-sky-300"
        status={stormStatus}
        visible={visibleLayers.storms}
        onToggle={() => onToggleLayer('storms')}
      >
        <Chip label="Active" value={stormEvents.length} color="text-sky-300" />
        <Chip
          label="Hurricanes"
          value={stormEvents.filter((e) => e.category >= 1).length}
          color="text-sky-300"
        />
        <Chip
          label="Major Cat 3+"
          value={stormEvents.filter((e) => (e.category ?? 0) >= 3).length}
          color="text-violet-300"
        />
      </Section>
    </div>
  )
}

function Chip({ label, value, color = 'text-orange-300' }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-2">
      <div className="text-[10px] leading-tight text-white/40">{label}</div>
      <div className={`mt-0.5 text-sm font-semibold ${color}`}>{value}</div>
    </div>
  )
}