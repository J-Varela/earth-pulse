import { Stars } from '@react-three/drei'

export default function StarsBackground() {
  return (
    <Stars
      radius={80}
      depth={50}
      count={4000}
      factor={4}
      saturation={0}
      fade
      speed={0.6}
    />
  )
}