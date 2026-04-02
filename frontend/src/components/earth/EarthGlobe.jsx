import { useFrame, useLoader } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

export default function EarthGlobe() {
  const meshRef = useRef()

  const dayMap = useLoader(THREE.TextureLoader, '/textures/earth_day.jpg')

  useFrame(({ clock }) => {
    if (!meshRef.current) return

    const t = clock.getElapsedTime()

    const breath = 1 + Math.sin(t * 0.6) * 0.008
    meshRef.current.scale.setScalar(breath)
  })

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1, 96, 96]} />
      <meshStandardMaterial
        map={dayMap}
        roughness={1}
        metalness={0.02}
        emissive={new THREE.Color('#07111f')}
        emissiveIntensity={0.18}
      />
    </mesh>
  )
}