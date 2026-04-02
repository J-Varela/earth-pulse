import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

export default function EarthAtmosphere() {
  const meshRef = useRef()

  useFrame(({ clock }) => {
    if (!meshRef.current) return

    const t = clock.getElapsedTime()
    const pulse = (Math.sin(t * 0.6) + 1) / 2

    meshRef.current.scale.setScalar(1.1 + pulse * 0.015)
    meshRef.current.material.opacity = 0.14 + pulse * 0.08
  })

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1.12, 96, 96]} />
      <meshBasicMaterial
        color={new THREE.Color('#4cc9f0')}
        transparent
        opacity={0.18}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  )
}