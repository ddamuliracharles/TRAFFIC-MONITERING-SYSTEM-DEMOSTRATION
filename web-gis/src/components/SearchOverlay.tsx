import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMapStore } from '../stores/mapStore'
import { searchApi, type SearchRoad, type SearchPlace } from '../api/client'
import { getBboxFromGeometry } from '../utils/bbox'
import styles from './SearchOverlay.module.css'

function bboxFromGeoJSON(geom: GeoJSON.Geometry | undefined): [[number, number], [number, number]] | null {
  if (!geom) return null
  const b = getBboxFromGeometry(geom)
  const [[minLon, minLat], [maxLon, maxLat]] = b
  if (minLon === maxLon && minLat === maxLat) {
    const d = 0.02
    return [[minLon - d, minLat - d], [maxLon + d, maxLat + d]]
  }
  return b
}

export function SearchOverlay() {
  const searchOpen = useMapStore((s) => s.searchOpen)
  const setSearchOpen = useMapStore((s) => s.setSearchOpen)
  const setPendingZoom = useMapStore((s) => s.setPendingZoom)
  const setSelectedRoadSegmentId = useMapStore((s) => s.setSelectedRoadSegmentId)
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [results, setResults] = useState<{ roads: SearchRoad[]; places: SearchPlace[] } | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const listRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!searchOpen) return
    const t = setTimeout(() => setDebounced(query.trim()), 300)
    return () => clearTimeout(t)
  }, [searchOpen, query])

  useEffect(() => {
    if (!debounced || debounced.length < 2) {
      setResults(null)
      setSelectedIndex(-1)
      setLoading(false)
      return
    }
    let cancelled = false
    const timeoutId = setTimeout(() => {
      if (!cancelled) {
        setLoading(false)
      }
    }, 10000)
    setLoading(true)
    searchApi(debounced, 10)
      .then((r) => {
        if (!cancelled) {
          setResults(r)
          setSelectedIndex(-1)
        }
      })
      .catch(() => {
        if (!cancelled) setResults({ roads: [], places: [] })
      })
      .finally(() => {
        clearTimeout(timeoutId)
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
      clearTimeout(timeoutId)
    }
  }, [debounced])

  const totalCount = results ? results.roads.length + results.places.length : 0
  const selectItem = useCallback(
    (road?: SearchRoad, place?: SearchPlace) => {
      if (road) {
        const bbox = bboxFromGeoJSON(road.bbox_geojson)
        if (bbox) {
          setPendingZoom({ bbox, segmentId: road.id })
          setSelectedRoadSegmentId(road.id)
        }
        navigate('/map')
        setSearchOpen(false)
        setQuery('')
        setResults(null)
      }
      if (place) {
        const bbox = bboxFromGeoJSON(place.bbox_geojson)
        if (bbox) {
          setPendingZoom({ bbox })
        }
        navigate('/map')
        setSearchOpen(false)
        setQuery('')
        setResults(null)
      }
    },
    [navigate, setSearchOpen, setPendingZoom, setSelectedRoadSegmentId]
  )

  useEffect(() => {
    if (selectedIndex < 0 || selectedIndex >= totalCount) return
    listRef.current?.children[selectedIndex]?.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex, totalCount])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setSearchOpen(false)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((i) => (i < totalCount - 1 ? i + 1 : i))
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((i) => (i > 0 ? i - 1 : -1))
      return
    }
    if (e.key === 'Enter' && totalCount > 0) {
      e.preventDefault()
      let idx = selectedIndex
      if (idx < 0) idx = 0
      const roads = results?.roads ?? []
      const places = results?.places ?? []
      if (idx < roads.length) selectItem(roads[idx], undefined)
      else selectItem(undefined, places[idx - roads.length])
    }
  }

  if (!searchOpen) return null

  return (
    <div className={styles.backdrop} onClick={() => setSearchOpen(false)}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <input
            type="text"
            className={styles.input}
            placeholder="Search roads, districts, structures..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
          />
          <button type="button" className={styles.closeBtn} onClick={() => setSearchOpen(false)}>
            ×
          </button>
        </div>
        <div className={styles.results} ref={listRef}>
          {loading && <p className={styles.muted}>Searching…</p>}
          {!loading && query.trim().length > 0 && query.trim().length < 2 && (
            <p className={styles.muted}>Type at least 2 characters to search.</p>
          )}
          {!loading && debounced && results && (
            <>
              {results.roads.length === 0 && results.places.length === 0 && (
                <p className={styles.muted}>No results found.</p>
              )}
              {results.roads.length > 0 && (
                <div className={styles.group}>
                  <div className={styles.groupTitle}>ROADS</div>
                  {results.roads.map((road, i) => (
                    <button
                      key={road.id}
                      type="button"
                      className={selectedIndex === i ? styles.itemActive : styles.item}
                      onClick={() => selectItem(road, undefined)}
                    >
                      {road.road_name || road.segment_code} {road.road_number ? `(${road.road_number})` : ''}
                      {road.district_name ? ` — ${road.district_name}` : ''}
                    </button>
                  ))}
                </div>
              )}
              {results.places.length > 0 && (
                <div className={styles.group}>
                  <div className={styles.groupTitle}>PLACES</div>
                  {results.places.map((place, i) => (
                    <button
                      key={place.id}
                      type="button"
                      className={selectedIndex === results.roads.length + i ? styles.itemActive : styles.item}
                      onClick={() => selectItem(undefined, place)}
                    >
                      {place.name} — {place.district_name || place.region_name || place.parish_name || place.type}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
