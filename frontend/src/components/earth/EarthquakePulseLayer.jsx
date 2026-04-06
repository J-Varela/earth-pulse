import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { latLngToVector3 } from '../../utils/latLngToVector3'

function markerColor(magnitude) {
  if (magnitude >= 6) return '#ef4444'
  if (magnitude >= 5) return '#f97316'
  if (magnitude >= 4) return '#eab308'
  return '#4ade80'
}

// Greedy cluster: keep only the highest-magnitude event within minDist degrees.
function clusterEvents(events, minDist) {
  const sorted = [...events].sort((a, b) => (b.magnitude ?? 0) - (a.magnitude ?? 0))
  const accepted = []
  for (const ev of sorted) {
    const { latitude: lat, longitude: lng } = ev
    if (typeof lat !== 'number' || typeof lng !== 'number') continue
    const clash = accepted.some((a) => {
      const dLat = lat - a.latitude
      const dLng = lng - a.longitude
      return Math.sqrt(dLat * dLat + dLng * dLng) < minDist
    })
    if (!clash) accepted.push(ev)
  }
  return accepted
}

function getPhaseSeed(position) {
  const seed = position.x * 12.9898 + position.y * 78.233 + position.z * 37.719
  return ((Math.sin(seed) * 43758.5453) % 1 + 1) % 1
}

function EarthquakeMarker({ position, magnitude = 1, onSelect }) {
  const ring1Ref = useRef()
  const ring2Ref = useRef()
  const coreRef = useRef()

  // Rotate local Y axis to point outward along the surface normal
  const quaternion = useMemo(
    () =>
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        position.clone().normalize(),
      ),
    [position],
  )

  const color = markerColor(magnitude)
  const armLength = Math.max(0.016, Math.min(magnitude * 0.006, 0.04))
  const armWidth = armLength * 0.22
  const coreSize = Math.max(0.003, Math.min(magnitude * 0.002, 0.008))
  // Cap ring expansion so rings don't bleed into neighbouring markers
  const maxRingScale = Math.max(0.018, Math.min(magnitude * 0.012, 0.055))
  const phase = useMemo(() => getPhaseSeed(position), [position])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const t1 = (t * 0.7 + phase) % 1
    const t2 = (t * 0.7 + phase + 0.5) % 1

    if (ring1Ref.current) {
      ring1Ref.current.scale.setScalar(t1 * maxRingScale)
      ring1Ref.current.material.opacity = (1 - t1) * 0.75
    }
    if (ring2Ref.current) {
      ring2Ref.current.scale.setScalar(t2 * maxRingScale)
      ring2Ref.current.material.opacity = (1 - t2) * 0.75
    }
    if (coreRef.current) {
      const pulse = (Math.sin(t * 4 + phase * Math.PI) + 1) / 2
      coreRef.current.material.opacity = 0.65 + pulse * 0.35
    }
  })

  return (
    <group
      position={position}
      quaternion={quaternion}
      onClick={(e) => { e.stopPropagation(); onSelect?.() }}
    >
      {/* Invisible hit zone — larger than visible geometry for easier clicking */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.025, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* Cross arm — one axis (offset slightly outward to prevent z-fight) */}
      <mesh position={[0, 0.0001, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[armLength, armWidth]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* Cross arm — perpendicular axis */}
      <mesh rotation={[Math.PI / 2, Math.PI / 2, 0]}>
        <planeGeometry args={[armLength, armWidth]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* Bright centre dot */}
      <mesh ref={coreRef} position={[0, 0.0002, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[coreSize, 16]} />
        <meshBasicMaterial color="#ffffff" transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* Two expanding shockwave rings staggered by half a period */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.78, 1, 32]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.78, 1, 32]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

export default function EarthquakePulseLayer({ events, onSelect }) {
  // Cluster before rendering: keep highest-magnitude event per ~2° cell
  const recentEvents = useMemo(
    () => clusterEvents(events.slice(0, 200), 2.0),
    [events],
  )

  return (
    <group>
      {recentEvents.map((event) => {
        const lat = event.latitude
        const lng = event.longitude

        if (typeof lat !== 'number' || typeof lng !== 'number') return null

        const position = latLngToVector3(lat, lng, 1.03)

        return (
          <EarthquakeMarker
            key={event.usgs_id || event.id}
            position={position}
            magnitude={event.magnitude ?? 1}
            onSelect={() => onSelect?.(event, 'earthquake')}
          />
        )
      })}
    </group>
  )
}
