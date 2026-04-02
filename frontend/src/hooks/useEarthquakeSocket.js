import { useEffect, useMemo, useState } from 'react'
import { API_BASE_URL, WS_BASE_URL } from '../api/client'

const WS_URL = `${WS_BASE_URL}/api/ws/earthquakes`
const API_URL = `${API_BASE_URL}/api/earthquakes`

const RECONNECT_DELAY_MS = 2000
const RECONNECT_DELAY_MAX_MS = 30000

export default function useEarthquakeSocket() {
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
        // Merge with any events already received via WebSocket instead of overwriting
        setEvents((prev) => {
          const merged = [...data, ...prev]
          const deduped = Array.from(
            new Map(merged.map((item) => [item.usgs_id, item])).values()
          )
          deduped.sort((a, b) => new Date(b.time) - new Date(a.time))
          return deduped.slice(0, 100)
        })
      } catch (error) {
        console.error('Failed to load initial earthquakes:', error)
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

          if (parsed.type === 'earthquake' && parsed.data) {
            setEvents((prev) => {
              const next = [parsed.data, ...prev]
              const deduped = Array.from(
                new Map(next.map((item) => [item.usgs_id, item])).values()
              )
              deduped.sort((a, b) => new Date(b.time) - new Date(a.time))
              return deduped.slice(0, 100)
            })
          }
        } catch (error) {
          console.error('Error parsing websocket message:', error)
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

  return useMemo(
    () => ({
      events,
      connectionStatus,
    }),
    [events, connectionStatus]
  )
}