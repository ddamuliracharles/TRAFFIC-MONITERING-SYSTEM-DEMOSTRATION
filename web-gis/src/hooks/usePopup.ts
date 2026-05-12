import { useCallback } from 'react'
import * as maplibregl from 'maplibre-gl'
import { useMapStore } from '../stores/mapStore'

const ROAD_LAYER_IDS = [
  'national_roads_api_line',
  'district_roads_line',
  'national_roads_heatmap',
  'district_roads_heatmap',
]

export function usePopup() {
  const setSelectedRoadSegmentId = useMapStore((s) => s.setSelectedRoadSegmentId)

  const showPopup = useCallback(
    (map: maplibregl.Map, featureId: string, type: 'road' | 'railway', _lngLat: maplibregl.LngLat) => {
      if (type === 'road') {
        setSelectedRoadSegmentId(featureId)
        return
      }
      if (type === 'railway') {
        const existing = document.getElementsByClassName('maplibregl-popup')
        for (let i = 0; i < existing.length; i++) existing[i].remove()
        new maplibregl.Popup({ closeButton: true })
          .setLngLat(_lngLat)
          .setHTML(`<div class="ugis-popup">Railway segment: ${featureId}</div>`)
          .addTo(map)
      }
    },
    [setSelectedRoadSegmentId]
  )
  return { showPopup }
}
