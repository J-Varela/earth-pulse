import * as THREE from 'three'

export default function OrbitRing({ radius = 1.5, inclination = 0, color = '#60a5fa' }) {
  return (
    <group rotation={[inclination, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.003, 8, 128]} />
        <meshBasicMaterial
          color={new THREE.Color(color)}
          transparent
          opacity={0.35}
        />
      </mesh>
    </group>
  )
}             