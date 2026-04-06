import { useRef, useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import EarthGlobe from './EarthGlobe'
import EarthClouds from './EarthClouds'
import EarthAtmosphere from './EarthAtmosphere'
import EarthquakePulseLayer from './EarthquakePulseLayer'
import VolcanicPulseLayer from './VolcanicPulseLayer'
import StormPulseLayer from './StormPulseLayer'
import StarsBackground from './StarsBackground'
import MarkerInfoPopup from './MarkerInfoPopup'

function CameraAnimator({ focusTarget }) {
  const { camera, controls } = useThree()
  const targetPos = useRef(null)

  useEffect(() => {
    if (!focusTarget) return
    const { latitude, longitude } = focusTarget
    const phi = (90 - latitude) * (Math.PI / 180)
    const theta = (longitude + 180) * (Math.PI / 180)
    const dist = camera.position.length()
    targetPos.current = new THREE.Vector3(
      -(dist * Math.sin(phi) * Math.cos(theta)),
      dist * Math.cos(phi),
      dist * Math.sin(phi) * Math.sin(theta),
    )
  }, [camera, focusTarget])

  useFrame(() => {
    if (!targetPos.current) return
    camera.position.lerp(targetPos.current, 0.06)
    if (controls) controls.update()
    if (camera.position.distanceTo(targetPos.current) < 0.01) {
      camera.position.copy(targetPos.current)
      targetPos.current = null
    }
  })

  return null
}

export default function EarthScene({ events, volcanicEvents = [], stormEvents = [], visibleLayers = { earthquakes: true, volcanoes: true, storms: true }, focusTarget = null }) {
  const [selected, setSelected] = useState(null) // { event, type }

  function handleSelect(event, type) {
    setSelected((prev) =>
      prev?.event === event ? null : { event, type },
    )
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Canvas camera={{ position: [0, 0, 4.5], fov: 45 }}>
        <color attach="background" args={['#020617']} />

        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 3, 5]} intensity={2.2} />
        <pointLight position={[-5, -3, -5]} intensity={0.6} />

        <StarsBackground />

        <group>
          <EarthGlobe />
          <EarthClouds />
          <EarthAtmosphere />
          {visibleLayers.earthquakes && <EarthquakePulseLayer events={events} onSelect={handleSelect} />}
          {visibleLayers.volcanoes && <VolcanicPulseLayer events={volcanicEvents} onSelect={handleSelect} />}
          {visibleLayers.storms && <StormPulseLayer events={stormEvents} onSelect={handleSelect} />}
        </group>

        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom
          minDistance={2.5}
          maxDistance={8}
        />

        <CameraAnimator focusTarget={focusTarget} />
      </Canvas>

      {selected && (
        <MarkerInfoPopup
          event={selected.event}
          type={selected.type}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
