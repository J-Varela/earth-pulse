import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { latLngToVector3 } from '../../utils/latLngToVector3'

function alertColor(alertLevel) {
  const level = (alertLevel ?? '').toUpperCase()
  if (level === 'RED') return '#ef4444'
  if (level === 'ORANGE') return '#f97316'
  if (level === 'YELLOW') return '#eab308'
  return '#fb923c'
}

const ALERT_PRIORITY = { RED: 3, ORANGE: 2, YELLOW: 1 }

// Greedy cluster: keep only the highest-alert event within minDist degrees.
function clusterEvents(events, minDist) {
  const sorted = [...events].sort(
    (a, b) =>
      (ALERT_PRIORITY[(b.alert_level ?? '').toUpperCase()] ?? 0) -
      (ALERT_PRIORITY[(a.alert_level ?? '').toUpperCase()] ?? 0),
  )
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

function VolcanoMarker({ position, alertLevel, onSelect }) {
  const lavaRef = useRef()
  const baseGlowRef = useRef()

  const quaternion = useMemo(
    () =>
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        position.clone().normalize(),
      ),
    [position],
  )

  const color = alertColor(alertLevel)
  const phase = useMemo(() => getPhaseSeed(position), [position])
  const coneHeight = 0.04
  const coneRadius = 0.01

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const breath = (Math.sin(t * 1.8 + phase * Math.PI * 2) + 1) / 2
    const fastPulse = (Math.sin(t * 4.5 + phase * Math.PI * 2) + 1) / 2

    // Lava blob at the summit throbs quickly
    if (lavaRef.current) {
      lavaRef.current.scale.setScalar(0.5 + fastPulse * 1.0)
      lavaRef.current.material.opacity = 0.55 + fastPulse * 0.45
    }
    // Base glow breathes slowly, expanding and contracting
    if (baseGlowRef.current) {
      baseGlowRef.current.material.opacity = 0.1 + breath * 0.5
      baseGlowRef.current.scale.setScalar(0.8 + breath * 0.4)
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
      {/* 6-sided cone — volcano mountain silhouette pointing outward */}
      <mesh position={[0, coneHeight / 2, 0]}>
        <coneGeometry args={[coneRadius, coneHeight, 6]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} />
      </mesh>
      {/* Lava blob at the summit */}
      <mesh ref={lavaRef} position={[0, coneHeight + 0.006, 0]}>
        <sphereGeometry args={[0.006, 8, 8]} />
        <meshBasicMaterial color="#ffffff" transparent depthWrite={false} />
      </mesh>
      {/* Glowing base ring that breathes */}
      <mesh ref={baseGlowRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[coneRadius * 1.2, coneRadius * 2.5, 32]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

export default function VolcanicPulseLayer({ events, onSelect }) {
  // Cluster before rendering: keep highest-alert event per ~1.5° cell
  const recentEvents = useMemo(
    () => clusterEvents(events.slice(0, 100), 1.5),
    [events],
  )

  return (
    <group>
      {recentEvents.map((event) => {
        const lat = event.latitude
        const lng = event.longitude

        if (typeof lat !== 'number' || typeof lng !== 'number') return null

        const position = latLngToVector3(lat, lng, 1.04)

        return (
          <VolcanoMarker
            key={event.id}
            position={position}
            alertLevel={event.alert_level}
            onSelect={() => onSelect?.(event, 'volcano')}
          />
        )
      })}
    </group>
  )
}
