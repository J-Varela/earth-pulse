import { useFrame, useLoader } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

export default function EarthClouds() {
  const meshRef = useRef()

  const cloudMap = useLoader(THREE.TextureLoader, '/textures/earth_clouds.jpg')

  useFrame(({ clock }) => {
    if (!meshRef.current) return

    const t = clock.getElapsedTime()
    meshRef.current.rotation.y += 0.0004

    const breath = 1.012 + Math.sin(t * 0.6) * 0.006
    meshRef.current.scale.setScalar(breath)
  })

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1.02, 96, 96]} />
      <meshStandardMaterial
        map={cloudMap}
        transparent
        opacity={0.18}
        depthWrite={false}
      />
    </mesh>
  )
}