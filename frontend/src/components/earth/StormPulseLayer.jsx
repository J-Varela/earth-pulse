import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { latLngToVector3 } from '../../utils/latLngToVector3'

// ---------------------------------------------------------------------------
// Color by category / storm type
// ---------------------------------------------------------------------------
function stormColor(category, stormType) {
  if (category >= 5) return '#7c3aed' // violet   — Cat 5
  if (category >= 4) return '#dc2626' // red      — Cat 4
  if (category >= 3) return '#ea580c' // orange-r — Cat 3
  if (category >= 2) return '#f97316' // orange   — Cat 2
  if (category >= 1) return '#eab308' // yellow   — Cat 1
  const t = (stormType || '').toLowerCase()
  if (t.includes('tropical storm') || t.includes('typhoon') || t.includes('cyclone')) return '#38bdf8' // sky-blue
  return '#94a3b8' // slate — Tropical Depression / unknown
}

function getPhaseSeed(position) {
  const seed = position.x * 12.9898 + position.y * 78.233 + position.z * 37.719
  return (((Math.sin(seed) * 43758.5453) % 1 + 1) % 1) * Math.PI * 2
}

// ---------------------------------------------------------------------------
// Single storm marker — animated concentric swirl
// ---------------------------------------------------------------------------
function StormMarker({ position, category, stormType, onSelect }) {
  const outerRef = useRef()
  const midRef = useRef()
  const innerRef = useRef()
  const glowRef = useRef()

  const color = stormColor(category, stormType)

  // Align marker to globe surface normal
  const quaternion = useMemo(
    () =>
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        position.clone().normalize(),
      ),
    [position],
  )

  const phase = useMemo(() => getPhaseSeed(position), [position])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + phase

    // Three rings spinning at different rates — counter-clockwise to evoke cyclone
    if (outerRef.current) outerRef.current.rotation.z = -t * 0.4
    if (midRef.current) midRef.current.rotation.z = t * 0.7
    if (innerRef.current) innerRef.current.rotation.z = -t * 1.2

    // Outer glow breathes
    if (glowRef.current) {
      const breath = (Math.sin(t * 1.5) + 1) / 2
      glowRef.current.material.opacity = 0.08 + breath * 0.18
      glowRef.current.scale.setScalar(0.85 + breath * 0.25)
    }
  })

  return (
    <group
      position={position}
      quaternion={quaternion}
      onClick={(e) => { e.stopPropagation(); onSelect?.() }}
    >
      {/* Invisible hit zone */}
      <mesh>
        <circleGeometry args={[0.04, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Outer ring — slowest spin */}
      <mesh ref={outerRef}>
        <ringGeometry args={[0.026, 0.034, 32, 1, 0, Math.PI * 1.5]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Mid ring — medium spin, opposite direction */}
      <mesh ref={midRef}>
        <ringGeometry args={[0.016, 0.022, 32, 1, 0, Math.PI * 1.6]} />
        <meshBasicMaterial color={color} transparent opacity={0.8} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Inner ring — fastest spin */}
      <mesh ref={innerRef}>
        <ringGeometry args={[0.007, 0.012, 24, 1, 0, Math.PI * 1.7]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Eye — calm center dot */}
      <mesh>
        <circleGeometry args={[0.004, 12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthWrite={false} />
      </mesh>

      {/* Outer glow halo */}
      <mesh ref={glowRef}>
        <ringGeometry args={[0.034, 0.055, 32]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Layer
// ---------------------------------------------------------------------------
export default function StormPulseLayer({ events, onSelect }) {
  const visible = useMemo(
    () =>
      events.filter(
        (e) =>
          typeof e.latitude === 'number' &&
          typeof e.longitude === 'number' &&
          e.is_active !== false,
      ),
    [events],
  )

  return (
    <group>
      {visible.map((event) => {
        const position = latLngToVector3(event.latitude, event.longitude, 1.04)
        return (
          <StormMarker
            key={event.storm_id ?? event.id}
            position={position}
            category={event.category}
            stormType={event.storm_type}
            onSelect={() => onSelect?.(event, 'storm')}
          />
        )
      })}
    </group>
  )
}
