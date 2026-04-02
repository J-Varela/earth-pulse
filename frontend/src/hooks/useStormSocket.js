import { useEffect, useState } from 'react'
import { API_BASE_URL, WS_BASE_URL } from '../api/client'

const WS_URL = `${WS_BASE_URL}/api/ws/storms`
const API_URL = `${API_BASE_URL}/api/storms`

const RECONNECT_DELAY_MS = 2000
const RECONNECT_DELAY_MAX_MS = 30000

export default function useStormSocket() {
  const [events, setEvents] = useState([])
  const [connectionStatus, setConnectionStatus] = useState('initializing')

  useEffect(() => {
    let socket
    let cancelled = false
    let reconnectTimeout = null
    let reconnectDelay = RECONNECT_DELAY_MS

    async function loadInitialEvents() {
      try {
        const response = await fetch(API_URL)
        const data = await response.json()
        if (!Array.isArray(data)) return
        setEvents((prev) => {
          const merged = [...data, ...prev]
          const deduped = Array.from(
            new Map(merged.map((item) => [item.storm_id, item])).values(),
          )
          // Most-recently-updated first
          deduped.sort(
            (a, b) => new Date(b.last_update ?? 0) - new Date(a.last_update ?? 0),
          )
          return deduped
        })
      } catch (error) {
        console.error('Failed to load initial storm data:', error)
      }
    }

    function connect() {
      if (cancelled) return
      setConnectionStatus('connecting')
      socket = new WebSocket(WS_URL)

      socket.onopen = () => {
        reconnectDelay = RECONNECT_DELAY_MS
        setConnectionStatus('connected')
        socket.send('frontend-connected')
      }

      socket.onclose = () => {
        if (cancelled) return
        setConnectionStatus('disconnected')
        reconnectTimeout = setTimeout(() => {
          reconnectDelay = Math.min(reconnectDelay * 2, RECONNECT_DELAY_MAX_MS)
          connect()
        }, reconnectDelay)
      }

      socket.onerror = () => {
        setConnectionStatus('error')
      }

      socket.onmessage = (message) => {
        if (cancelled) return
        try {
          const parsed = JSON.parse(message.data)
          if (parsed.type === 'storm' && parsed.data) {
            setEvents((prev) => {
              // Upsert by storm_id — storms update in place, not accumulate
              const map = new Map(prev.map((s) => [s.storm_id, s]))
              map.set(parsed.data.storm_id, parsed.data)
              return Array.from(map.values()).sort(
                (a, b) => new Date(b.last_update ?? 0) - new Date(a.last_update ?? 0),
              )
            })
          }
        } catch (error) {
          console.error('Error parsing storm websocket message:', error)
        }
      }
    }

    loadInitialEvents()
    connect()

    return () => {
      cancelled = true
      clearTimeout(reconnectTimeout)
      if (socket) {
        if (socket.readyState === WebSocket.CONNECTING) {
          socket.onopen = () => socket.close()
        } else {
          socket.close()
        }
      }
    }
  }, [])

  return { events, connectionStatus }
}
