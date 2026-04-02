import { API_BASE_URL } from './client'

export async function fetchStorms() {
  const res = await fetch(`${API_BASE_URL}/api/storms`)
  if (!res.ok) throw new Error('Failed to fetch storms')
  return await res.json()
}
