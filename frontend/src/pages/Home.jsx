import { useState } from 'react'
import AppShell from '../components/layout/AppShell'
import EarthScene from '../components/earth/EarthScene'
import EventFeedPanel from '../components/panels/EventFeedPanel'
import LiveStatsPanel from '../components/panels/LiveStatsPanel'
import useEarthquakeSocket from '../hooks/useEarthquakeSocket'
import useVolcanicSocket from '../hooks/useVolcanicSocket'
import useStormSocket from '../hooks/useStormSocket'

export default function Home() {
  const { events, connectionStatus } = useEarthquakeSocket()
  const { events: volcanicEvents, connectionStatus: volcanicStatus } = useVolcanicSocket()
  const { events: stormEvents, connectionStatus: stormStatus } = useStormSocket()

  const [visibleLayers, setVisibleLayers] = useState({
    earthquakes: true,
    volcanoes: true,
    storms: true,
  })
  const [focusTarget, setFocusTarget] = useState(null)

  function toggleLayer(layer) {
    setVisibleLayers((prev) => ({ ...prev, [layer]: !prev[layer] }))
  }

  function handleFocusEvent(event) {
    if (event?.latitude != null && event?.longitude != null) {
      setFocusTarget({ latitude: event.latitude, longitude: event.longitude })
    }
  }

  return (
    <AppShell
      leftPanel={
        <LiveStatsPanel
          events={events}
          connectionStatus={connectionStatus}
          volcanicEvents={volcanicEvents}
          volcanicStatus={volcanicStatus}
          stormEvents={stormEvents}
          stormStatus={stormStatus}
          visibleLayers={visibleLayers}
          onToggleLayer={toggleLayer}
        />
      }
      rightPanel={
        <EventFeedPanel
          events={events}
          volcanicEvents={volcanicEvents}
          stormEvents={stormEvents}
          onFocusEvent={handleFocusEvent}
        />
      }
    >
      <EarthScene
        events={events}
        volcanicEvents={volcanicEvents}
        stormEvents={stormEvents}
        visibleLayers={visibleLayers}
        focusTarget={focusTarget}
      />
    </AppShell>
  )
}