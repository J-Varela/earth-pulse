export default function MarkerInfoPopup({ event, type, onClose }) {
  if (!event) return null

  const isEarthquake = type === 'earthquake'
  const isStorm = type === 'storm'

  const time = event.time
    ? new Date(event.time).toUTCString().replace(' GMT', ' UTC')
    : event.timestamp
    ? new Date(event.timestamp).toUTCString().replace(' GMT', ' UTC')
    : 'Unknown'

  const lat = typeof event.latitude === 'number' ? event.latitude.toFixed(3) : '—'
  const lng = typeof event.longitude === 'number' ? event.longitude.toFixed(3) : '—'

  function titleText() {
    if (isEarthquake) return event.place || event.title || 'Earthquake'
    if (isStorm) return event.name || 'Tropical Cyclone'
    return event.volcano_name || event.name || 'Volcano'
  }

  function iconText() {
    if (isEarthquake) return '⊕'
    if (isStorm) return '🌀'
    return '▲'
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none',
        zIndex: 20,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        width: 0,
        height: 0,
      }}
    >
      <div
        style={{ pointerEvents: 'all' }}
        className="marker-popup"
      >
        {/* Header */}
        <div className="marker-popup-header">
          <span className="marker-popup-icon">{iconText()}</span>
          <span className="marker-popup-title">{titleText()}</span>
          <button className="marker-popup-close" onClick={onClose}>✕</button>
        </div>

        {/* Body */}
        <div className="marker-popup-body">
          {isEarthquake ? (
            <>
              <Row label="Magnitude" value={event.magnitude != null ? event.magnitude.toFixed(1) : '—'} />
              <Row label="Depth" value={event.depth != null ? `${Number(event.depth).toFixed(1)} km` : '—'} />
              <Row label="Time" value={time} />
              <Row label="Coordinates" value={`${lat}°, ${lng}°`} />
            </>
          ) : isStorm ? (
            <>
              <Row
                label="Type"
                value={
                  event.storm_type +
                  (event.category ? ` (Cat ${event.category})` : '')
                }
              />
              <Row
                label="Wind"
                value={event.wind_speed != null ? `${Math.round(event.wind_speed)} kt` : '—'}
              />
              <Row
                label="Pressure"
                value={event.pressure != null ? `${Math.round(event.pressure)} hPa` : '—'}
              />
              {event.movement_dir != null && event.movement_speed != null && (
                <Row
                  label="Moving"
                  value={`${Math.round(event.movement_speed)} kt @ ${event.movement_dir}°`}
                />
              )}
              {event.basin && <Row label="Basin" value={event.basin} />}
              <Row label="Position" value={`${lat}°, ${lng}°`} />
              <Row label="Updated" value={time} />
            </>
          ) : (
            <>
              <Row label="Alert" value={(event.alert_level || 'Unknown').toUpperCase()} />
              <Row label="Activity" value={event.activity_type || event.eruption_type || '—'} />
              <Row label="Time" value={time} />
              <Row label="Coordinates" value={`${lat}°, ${lng}°`} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="marker-popup-row">
      <span className="marker-popup-label">{label}</span>
      <span className="marker-popup-value">{value}</span>
    </div>
  )
}
