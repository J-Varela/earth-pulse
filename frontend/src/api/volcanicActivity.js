import { API_BASE_URL } from './client'

export async function fetchVolcanicActivity() {
  const res = await fetch(`${API_BASE_URL}/api/volcanic-activity`)
  if (!res.ok) throw new Error('Failed to fetch volcanic activity')
  return await res.json()
}
