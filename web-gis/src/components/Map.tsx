import { useEffect, useRef, useCallback, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import { useMapStore, getScope } from '../stores/mapStore'
import { RoadLayer } from './RoadLayer'
import { RailwayLayer } from './RailwayLayer'
import { usePopup } from '../hooks/usePopup'
import {
  getRoadsGeojson,
  getRailwaysGeojson,
  getStructuresGeojson,
  getTrafficStationsGeojson,
  getRailwayStationsGeojson,
  getRoadReservesGeojson,
  getDistrictsGeojson,
  getRegions,
  getRegion,
  getDistrict,
  getCounty,
  getSubCounty,
  getParish,
  getVillage,
} from '../api/client'
import {
  DEFAULT_BASEMAP_STYLE,
  ROAD_CLASS_COLORS,
  ROAD_CLASS_WIDTH,
  ROAD_CLASS_A_CASING,
  ROAD_TRACK_COLOR,
  ROAD_TRACK_WIDTH,
  ROAD_TRACK_DASH,
  PCI_LINE_COLOR_EXPR,
  RAILWAY_STATUS_COLORS,
  RAILWAY_STATUS_WIDTH,
  RAILWAY_STATUS_DASH,
  BOUNDARY,
  SPOTLIGHT,
  MAPBOX_SATELLITE_STYLE,
  MAPBOX_TERRAIN_STYLE,
} from '../config'
import { getBboxFromGeometry, getBboxFromFeatures } from '../utils/bbox'

const DEFAULT_STYLE = DEFAULT_BASEMAP_STYLE
const DEFAULT_CENTER: [number, number] = [32.58, 0.35] // Kampala
const DEFAULT_ZOOM = 10
// Uganda bounding box (lon, lat): SW [29.2, -1.5], NE [35.0, 4.2]
const UGANDA_BOUNDS: [[number, number], [number, number]] = [
  [29.2, -1.5],
  [35.0, 4.2],
]

const NATIONAL_ROADS_SOURCE_ID = 'national_roads_api_source'
const NATIONAL_ROADS_LAYER_ID = 'national_roads_api_line'
const NATIONAL_RAILWAYS_SOURCE_ID = 'national_railways_api_source'
const NATIONAL_RAILWAYS_LAYER_ID = 'national_railways_api_line'
const DISTRICT_SOURCE_ID = 'district_roads_source'
const DISTRICT_LAYER_ID = 'district_roads_line'
const DISTRICT_BOUNDARY_SOURCE_ID = 'district_boundary_source'
const DISTRICT_BOUNDARY_LAYER_ID = 'district_boundary_fill'
const NATIONAL_HEATMAP_LAYER_ID = 'national_roads_heatmap'
const DISTRICT_HEATMAP_LAYER_ID = 'district_roads_heatmap'
const NATIONAL_FLOOD_LAYER_ID = 'national_roads_flood'
const DISTRICT_FLOOD_LAYER_ID = 'district_roads_flood'
const STRUCTURES_SOURCE_ID = 'structures_source'
const STRUCTURES_LAYER_ID = 'structures_circle'
const TRAFFIC_SOURCE_ID = 'traffic_stations_source'
const TRAFFIC_LAYER_ID = 'traffic_stations_circle'
const RAILWAY_STATIONS_SOURCE_ID = 'railway_stations_source'
const RAILWAY_STATIONS_LAYER_ID = 'railway_stations_circle'
const RESERVES_SOURCE_ID = 'road_reserves_source'
const RESERVES_LAYER_ID = 'road_reserves_fill'
const ALL_DISTRICTS_SOURCE_ID = 'all_districts_source'
const ALL_DISTRICTS_FILL_LAYER_ID = 'all_districts_fill'
const ALL_DISTRICTS_LINE_LAYER_ID = 'all_districts_line'
const ALL_DISTRICTS_SYMBOL_LAYER_ID = 'all_districts_symbol'
const REGIONS_SOURCE_ID = 'regions_source'
const REGIONS_FILL_LAYER_ID = 'regions_fill'
const REGIONS_LINE_LAYER_ID = 'regions_line'
const REGIONS_SYMBOL_LAYER_ID = 'regions_symbol'
const NATIONAL_ROADS_CASING_LAYER_ID = 'national_roads_api_casing'
const DISTRICT_ROADS_CASING_LAYER_ID = 'district_roads_casing'

const FLOOD_COLOR_EXPR = [
  'match', ['get', 'flood_risk'],
  'Seasonal', '#eab308', 'High', '#f97316', 'Very High', '#ef4444', '#94a3b8',
]

/** Road filter: Class A only (national view) */
const ROAD_FILTER_MAJOR = ['in', ['get', 'road_class'], ['literal', ['A', 'B']]]
/** Road filter: all classes except track */
const ROAD_FILTER_ALL = ['in', ['get', 'road_class'], ['literal', ['A', 'B', 'C', 'D', 'Urban']]]
/** Track/unclassified: Village or missing */
const ROAD_FILTER_TRACK = ['any', ['==', ['get', 'road_class'], 'Village'], ['==', ['get', 'road_class'], '']]

export function Map() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [styleLoaded, setStyleLoaded] = useState(false)
  const { showPopup } = usePopup()
  const scope = useMapStore((s) => getScope(s))
  const roadsVisible = useMapStore((s) => s.roadsVisible)
  const conditionHeatmapVisible = useMapStore((s) => s.conditionHeatmapVisible)
  const floodRiskVisible = useMapStore((s) => s.floodRiskVisible)
  const structuresVisible = useMapStore((s) => s.structuresVisible)
  const trafficStationsVisible = useMapStore((s) => s.trafficStationsVisible)
  const railwayStationsVisible = useMapStore((s) => s.railwayStationsVisible)
  const roadReservesVisible = useMapStore((s) => s.roadReservesVisible)
  const boundariesVisible = useMapStore((s) => s.boundariesVisible)
  const basemapStyle = useMapStore((s) => s.basemapStyle)
  const pendingZoom = useMapStore((s) => s.pendingZoom)
  const setPendingZoom = useMapStore((s) => s.setPendingZoom)

  const initMap = useCallback(() => {
    if (!containerRef.current || mapRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: DEFAULT_STYLE,
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      maxBounds: UGANDA_BOUNDS,
    })
    map.on('error', (e: { error?: { message?: string } }) => {
      if (e?.error?.message === 'Failed to fetch') return
      console.error('Map error:', e)
    })
    mapRef.current = map

    map.on('load', () => {
      useMapStore.getState().setMapInstance(map)
      // All-districts layer (boundaries + names), below selected-district highlight
      map.addSource(ALL_DISTRICTS_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: ALL_DISTRICTS_FILL_LAYER_ID,
        type: 'fill',
        source: ALL_DISTRICTS_SOURCE_ID,
        paint: {
          'fill-color': BOUNDARY.district.unselectedFill,
          'fill-opacity': 1,
        },
      })
      map.addLayer({
        id: ALL_DISTRICTS_LINE_LAYER_ID,
        type: 'line',
        source: ALL_DISTRICTS_SOURCE_ID,
        paint: {
          'line-color': BOUNDARY.district.stroke,
          'line-width': BOUNDARY.district.strokeWidth,
        },
      })
      map.addLayer({
        id: ALL_DISTRICTS_SYMBOL_LAYER_ID,
        type: 'symbol',
        source: ALL_DISTRICTS_SOURCE_ID,
        layout: {
          'text-field': ['get', 'name'],
          'text-size': BOUNDARY.district.labelSize,
          'text-anchor': 'center',
          'text-halo-color': 'rgba(255,255,255,0.9)',
          'text-halo-width': 2,
        },
        paint: { 'text-color': '#1e293b' },
      })
      if (map.getLayer(ALL_DISTRICTS_FILL_LAYER_ID)) {
        map.setLayoutProperty(ALL_DISTRICTS_FILL_LAYER_ID, 'visibility', 'none')
      }
      if (map.getLayer(ALL_DISTRICTS_LINE_LAYER_ID)) {
        map.setLayoutProperty(ALL_DISTRICTS_LINE_LAYER_ID, 'visibility', 'none')
      }
      if (map.getLayer(ALL_DISTRICTS_SYMBOL_LAYER_ID)) {
        map.setLayoutProperty(ALL_DISTRICTS_SYMBOL_LAYER_ID, 'visibility', 'none')
      }
      map.addSource(REGIONS_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: REGIONS_FILL_LAYER_ID,
        type: 'fill',
        source: REGIONS_SOURCE_ID,
        paint: { 'fill-color': 'transparent' },
      })
      map.addLayer({
        id: REGIONS_LINE_LAYER_ID,
        type: 'line',
        source: REGIONS_SOURCE_ID,
        paint: {
          'line-color': BOUNDARY.region.stroke,
          'line-width': BOUNDARY.region.strokeWidth,
        },
      })
      map.addLayer({
        id: REGIONS_SYMBOL_LAYER_ID,
        type: 'symbol',
        source: REGIONS_SOURCE_ID,
        layout: {
          'text-field': ['get', 'name'],
          'text-size': BOUNDARY.region.labelSize,
          'text-transform': 'uppercase',
          'text-anchor': 'center',
          'text-halo-color': 'rgba(255,255,255,0.9)',
          'text-halo-width': 2,
        },
        paint: { 'text-color': '#0A1F44' },
      })
      map.setLayoutProperty(REGIONS_FILL_LAYER_ID, 'visibility', 'none')
      map.setLayoutProperty(REGIONS_LINE_LAYER_ID, 'visibility', 'none')
      map.setLayoutProperty(REGIONS_SYMBOL_LAYER_ID, 'visibility', 'none')
      map.addSource(DISTRICT_BOUNDARY_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: DISTRICT_BOUNDARY_LAYER_ID,
        type: 'fill',
        source: DISTRICT_BOUNDARY_SOURCE_ID,
        paint: {
          'fill-color': SPOTLIGHT.selectedFill,
          'fill-opacity': 1,
          'fill-outline-color': SPOTLIGHT.selectedBorder,
        },
      })
      if (map.getLayer(DISTRICT_BOUNDARY_LAYER_ID)) {
        map.setLayoutProperty(DISTRICT_BOUNDARY_LAYER_ID, 'visibility', 'none')
      }
      // National roads from API (visible when no scope / national view)
      map.addSource(NATIONAL_ROADS_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: NATIONAL_ROADS_CASING_LAYER_ID,
        type: 'line',
        source: NATIONAL_ROADS_SOURCE_ID,
        filter: ['==', ['get', 'road_class'], 'A'],
        paint: {
          'line-color': ROAD_CLASS_A_CASING,
          'line-width': 6,
        },
      })
      map.addLayer({
        id: NATIONAL_ROADS_LAYER_ID,
        type: 'line',
        source: NATIONAL_ROADS_SOURCE_ID,
        minzoom: 0,
        filter: ROAD_FILTER_MAJOR,
        paint: {
          'line-color': [
            'match', ['get', 'road_class'],
            'A', ROAD_CLASS_COLORS.A, 'B', ROAD_CLASS_COLORS.B, 'C', ROAD_CLASS_COLORS.C,
            'D', ROAD_CLASS_COLORS.D, 'Urban', ROAD_CLASS_COLORS.Urban, 'Village', ROAD_TRACK_COLOR,
            ROAD_TRACK_COLOR,
          ],
          'line-width': [
            'match', ['get', 'road_class'],
            'A', ROAD_CLASS_WIDTH.A, 'B', ROAD_CLASS_WIDTH.B, 'C', ROAD_CLASS_WIDTH.C,
            'D', ROAD_CLASS_WIDTH.D, 'Urban', ROAD_CLASS_WIDTH.Urban, 'Village', ROAD_TRACK_WIDTH,
            ROAD_TRACK_WIDTH,
          ],
        },
      })
      map.setLayoutProperty(NATIONAL_ROADS_CASING_LAYER_ID, 'visibility', 'none')
      if (map.getLayer(NATIONAL_ROADS_LAYER_ID)) {
        map.setLayoutProperty(NATIONAL_ROADS_LAYER_ID, 'visibility', 'none')
      }
      // National railways from API
      map.addSource(NATIONAL_RAILWAYS_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: NATIONAL_RAILWAYS_LAYER_ID,
        type: 'line',
        source: NATIONAL_RAILWAYS_SOURCE_ID,
        paint: {
          'line-color': [
            'match', ['get', 'operational_status'],
            'Operational', RAILWAY_STATUS_COLORS.Operational,
            'Degraded', RAILWAY_STATUS_COLORS.Degraded,
            'Suspended', RAILWAY_STATUS_COLORS.Suspended,
            'Abandoned', RAILWAY_STATUS_COLORS.Abandoned,
            'Under Construction', RAILWAY_STATUS_COLORS['Under Construction'],
            'Proposed', RAILWAY_STATUS_COLORS.Proposed,
            '#94a3b8',
          ],
          'line-width': [
            'match', ['get', 'operational_status'],
            'Operational', RAILWAY_STATUS_WIDTH.Operational,
            'Degraded', RAILWAY_STATUS_WIDTH.Degraded,
            'Suspended', RAILWAY_STATUS_WIDTH.Suspended,
            'Abandoned', RAILWAY_STATUS_WIDTH.Abandoned,
            'Under Construction', RAILWAY_STATUS_WIDTH['Under Construction'],
            'Proposed', RAILWAY_STATUS_WIDTH.Proposed,
            2,
          ],
          'line-dasharray': RAILWAY_STATUS_DASH.Operational ?? [6, 4],
        },
      })
      if (map.getLayer(NATIONAL_RAILWAYS_LAYER_ID)) {
        map.setLayoutProperty(NATIONAL_RAILWAYS_LAYER_ID, 'visibility', 'none')
      }
      RoadLayer.addToMap(map)
      RailwayLayer.addToMap(map)
      map.addSource(DISTRICT_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: DISTRICT_ROADS_CASING_LAYER_ID,
        type: 'line',
        source: DISTRICT_SOURCE_ID,
        filter: ['==', ['get', 'road_class'], 'A'],
        paint: {
          'line-color': ROAD_CLASS_A_CASING,
          'line-width': 6,
        },
      })
      map.addLayer({
        id: DISTRICT_LAYER_ID,
        type: 'line',
        source: DISTRICT_SOURCE_ID,
        minzoom: 0,
        filter: ['any', ROAD_FILTER_ALL, ['==', ['get', 'road_class'], 'Village']],
        paint: {
          'line-color': [
            'match', ['get', 'road_class'],
            'A', ROAD_CLASS_COLORS.A, 'B', ROAD_CLASS_COLORS.B, 'C', ROAD_CLASS_COLORS.C,
            'D', ROAD_CLASS_COLORS.D, 'Urban', ROAD_CLASS_COLORS.Urban, 'Village', ROAD_TRACK_COLOR,
            ROAD_TRACK_COLOR,
          ],
          'line-width': [
            'match', ['get', 'road_class'],
            'A', ROAD_CLASS_WIDTH.A, 'B', ROAD_CLASS_WIDTH.B, 'C', ROAD_CLASS_WIDTH.C,
            'D', ROAD_CLASS_WIDTH.D, 'Urban', ROAD_CLASS_WIDTH.Urban, 'Village', ROAD_TRACK_WIDTH,
            ROAD_TRACK_WIDTH,
          ],
        },
      })
      map.setLayoutProperty(DISTRICT_ROADS_CASING_LAYER_ID, 'visibility', 'none')
      if (map.getLayer(DISTRICT_LAYER_ID)) {
        map.setLayoutProperty(DISTRICT_LAYER_ID, 'visibility', 'none')
      }
      map.addLayer({
        id: NATIONAL_HEATMAP_LAYER_ID,
        type: 'line',
        source: NATIONAL_ROADS_SOURCE_ID,
        filter: ROAD_FILTER_MAJOR,
        paint: { 'line-color': PCI_LINE_COLOR_EXPR, 'line-width': 2.5 },
      })
      if (map.getLayer(NATIONAL_HEATMAP_LAYER_ID)) {
        map.setLayoutProperty(NATIONAL_HEATMAP_LAYER_ID, 'visibility', 'none')
      }
      map.addLayer({
        id: DISTRICT_HEATMAP_LAYER_ID,
        type: 'line',
        source: DISTRICT_SOURCE_ID,
        filter: ['any', ROAD_FILTER_ALL, ['==', ['get', 'road_class'], 'Village']],
        paint: { 'line-color': PCI_LINE_COLOR_EXPR, 'line-width': 3 },
      })
      if (map.getLayer(DISTRICT_HEATMAP_LAYER_ID)) {
        map.setLayoutProperty(DISTRICT_HEATMAP_LAYER_ID, 'visibility', 'none')
      }
      map.addLayer({
        id: NATIONAL_FLOOD_LAYER_ID,
        type: 'line',
        source: NATIONAL_ROADS_SOURCE_ID,
        filter: ['in', ['get', 'flood_risk'], ['literal', ['Seasonal', 'High', 'Very High']]],
        paint: { 'line-color': FLOOD_COLOR_EXPR, 'line-width': 4, 'line-opacity': 0.9 },
      })
      if (map.getLayer(NATIONAL_FLOOD_LAYER_ID)) {
        map.setLayoutProperty(NATIONAL_FLOOD_LAYER_ID, 'visibility', 'none')
      }
      map.addLayer({
        id: DISTRICT_FLOOD_LAYER_ID,
        type: 'line',
        source: DISTRICT_SOURCE_ID,
        filter: ['in', ['get', 'flood_risk'], ['literal', ['Seasonal', 'High', 'Very High']]],
        paint: { 'line-color': FLOOD_COLOR_EXPR, 'line-width': 4, 'line-opacity': 0.9 },
      })
      if (map.getLayer(DISTRICT_FLOOD_LAYER_ID)) {
        map.setLayoutProperty(DISTRICT_FLOOD_LAYER_ID, 'visibility', 'none')
      }
      map.addSource(STRUCTURES_SOURCE_ID, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({
        id: STRUCTURES_LAYER_ID,
        type: 'circle',
        source: STRUCTURES_SOURCE_ID,
        paint: {
          'circle-radius': ['match', ['get', 'structure_type'], 'Bridge', 8, 'Culvert', 5, 'Drift', 6, 5],
          'circle-color': ['match', ['get', 'structure_type'], 'Bridge', '#3b82f6', 'Culvert', '#6b7280', 'Drift', '#92400e', '#475569'],
          'circle-stroke-width': 1,
          'circle-stroke-color': '#fff',
        },
      })
      if (map.getLayer(STRUCTURES_LAYER_ID)) {
        map.setLayoutProperty(STRUCTURES_LAYER_ID, 'visibility', 'none')
      }
      map.addSource(TRAFFIC_SOURCE_ID, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({
        id: TRAFFIC_LAYER_ID,
        type: 'circle',
        source: TRAFFIC_SOURCE_ID,
        paint: { 'circle-radius': 6, 'circle-color': '#0ea5e9', 'circle-stroke-width': 1, 'circle-stroke-color': '#fff' },
      })
      if (map.getLayer(TRAFFIC_LAYER_ID)) {
        map.setLayoutProperty(TRAFFIC_LAYER_ID, 'visibility', 'none')
      }
      map.addSource(RAILWAY_STATIONS_SOURCE_ID, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({
        id: RAILWAY_STATIONS_LAYER_ID,
        type: 'circle',
        source: RAILWAY_STATIONS_SOURCE_ID,
        paint: { 'circle-radius': 6, 'circle-color': '#7c3aed', 'circle-stroke-width': 1, 'circle-stroke-color': '#fff' },
      })
      if (map.getLayer(RAILWAY_STATIONS_LAYER_ID)) {
        map.setLayoutProperty(RAILWAY_STATIONS_LAYER_ID, 'visibility', 'none')
      }
      map.addSource(RESERVES_SOURCE_ID, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({
        id: RESERVES_LAYER_ID,
        type: 'fill',
        source: RESERVES_SOURCE_ID,
        paint: { 'fill-color': '#fef08a', 'fill-opacity': 0.35, 'fill-outline-color': '#f97316' },
      })
      if (map.getLayer(RESERVES_LAYER_ID)) {
        map.setLayoutProperty(RESERVES_LAYER_ID, 'visibility', 'none')
      }
      RoadLayer.onClick(map, (feature, lngLat) => {
        if (feature?.properties?.id && lngLat) showPopup(map, feature.properties.id, 'road', lngLat)
      })
      RailwayLayer.onClick(map, (feature, lngLat) => {
        if (feature?.properties?.id && lngLat) showPopup(map, feature.properties.id, 'railway', lngLat)
      })
      map.on('click', (e) => {
        const features = map.queryRenderedFeatures(e.point)
        const onRoad = features.some(
          (f) =>
            f.layer.id === NATIONAL_ROADS_LAYER_ID ||
            f.layer.id === DISTRICT_LAYER_ID ||
            f.layer.id === NATIONAL_HEATMAP_LAYER_ID ||
            f.layer.id === DISTRICT_HEATMAP_LAYER_ID
        )
        if (!onRoad) useMapStore.getState().setSelectedRoadSegmentId(null)
      })
      map.on('click', DISTRICT_LAYER_ID, (e) => {
        const f = e.features?.[0]
        if (f?.properties?.id && e.lngLat) showPopup(map, f.properties.id as string, 'road', e.lngLat)
      })
      map.getCanvas().style.cursor = ''
      map.on('mouseenter', DISTRICT_LAYER_ID, () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', DISTRICT_LAYER_ID, () => { map.getCanvas().style.cursor = '' })
      map.on('click', NATIONAL_ROADS_LAYER_ID, (e) => {
        const f = e.features?.[0]
        if (f?.properties?.id && e.lngLat) showPopup(map, f.properties.id as string, 'road', e.lngLat)
      })
      map.on('mouseenter', NATIONAL_ROADS_LAYER_ID, () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', NATIONAL_ROADS_LAYER_ID, () => { map.getCanvas().style.cursor = '' })
      map.on('click', NATIONAL_RAILWAYS_LAYER_ID, (e) => {
        const f = e.features?.[0]
        if (f?.properties?.id && e.lngLat) showPopup(map, f.properties.id as string, 'railway', e.lngLat)
      })
      map.on('mouseenter', NATIONAL_RAILWAYS_LAYER_ID, () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', NATIONAL_RAILWAYS_LAYER_ID, () => { map.getCanvas().style.cursor = '' })
      const onDistrictClick = (e: maplibregl.MapMouseEvent & { features?: maplibregl.GeoJSONFeature[] }) => {
        const f = e.features?.[0]
        const id = f?.properties?.id as string | undefined
        const regionId = (f?.properties?.region_id as string | null | undefined) ?? ''
        if (id) useMapStore.getState().setDistrictWithRegion(id, regionId)
      }
      map.on('click', ALL_DISTRICTS_FILL_LAYER_ID, onDistrictClick)
      map.on('click', ALL_DISTRICTS_LINE_LAYER_ID, onDistrictClick)
      map.on('mouseenter', ALL_DISTRICTS_FILL_LAYER_ID, () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', ALL_DISTRICTS_FILL_LAYER_ID, () => { map.getCanvas().style.cursor = '' })
      map.on('mouseenter', ALL_DISTRICTS_LINE_LAYER_ID, () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', ALL_DISTRICTS_LINE_LAYER_ID, () => { map.getCanvas().style.cursor = '' })
      // Initial view: fit to Uganda
      map.fitBounds(UGANDA_BOUNDS, { padding: 40, maxZoom: 12 })
      setStyleLoaded(true)
    })
  }, [showPopup])

  useEffect(() => {
    initMap()
    return () => {
      setStyleLoaded(false)
      useMapStore.getState().setMapInstance(null)
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [initMap])

  // Load national roads and railways when national view or region selected
  useEffect(() => {
    const map = mapRef.current
    if (!map?.getSource(NATIONAL_ROADS_SOURCE_ID) || !styleLoaded) return
    const isNationalOrRegion = !scope || scope.level === 'region'
    if (!isNationalOrRegion) return
    const roadsSource = map.getSource(NATIONAL_ROADS_SOURCE_ID) as maplibregl.GeoJSONSource
    const railwaysSource = map.getSource(NATIONAL_RAILWAYS_SOURCE_ID) as maplibregl.GeoJSONSource
    if (!roadsSource || !railwaysSource) return
    const regionId = scope?.level === 'region' ? scope.id : undefined
    Promise.all([
      getRoadsGeojson({ region_id: regionId, limit: 5000 }).catch(() => ({ type: 'FeatureCollection' as const, features: [] })),
      getRailwaysGeojson({ limit: 2000 }).catch(() => ({ type: 'FeatureCollection' as const, features: [] })),
    ])
      .then(([roadsGeo, railwaysGeo]) => {
        roadsSource.setData(roadsGeo)
        railwaysSource.setData(railwaysGeo)
      })
      .catch(() => {
        roadsSource.setData({ type: 'FeatureCollection', features: [] })
        railwaysSource.setData({ type: 'FeatureCollection', features: [] })
      })
  }, [styleLoaded, scope])

  const CACHE_KEY = 'ugis_districts_geojson'
  const STATIC_DISTRICTS_URL = '/uganda-districts.geojson'

  function loadDistrictsGeoJson(): Promise<GeoJSON.FeatureCollection> {
    return getDistrictsGeojson().then((geo) => {
      if (geo.features && geo.features.length > 0) return geo
      return fetch(STATIC_DISTRICTS_URL)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Not found'))))
        .then((staticGeo: GeoJSON.FeatureCollection) => staticGeo.features?.length ? staticGeo : geo)
    })
  }

  useEffect(() => {
    const map = mapRef.current
    if (!map?.getSource(ALL_DISTRICTS_SOURCE_ID) || !styleLoaded) return
    const source = map.getSource(ALL_DISTRICTS_SOURCE_ID) as maplibregl.GeoJSONSource
    if (!source) return
    loadDistrictsGeoJson()
      .then((geo) => {
        source.setData(geo)
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(geo))
        } catch {
          // ignore quota or disabled localStorage
        }
      })
      .catch(() => {
        try {
          const cached = localStorage.getItem(CACHE_KEY)
          if (cached) {
            const geo = JSON.parse(cached) as GeoJSON.FeatureCollection
            source.setData(geo)
            return
          }
        } catch {
          // ignore
        }
        fetch(STATIC_DISTRICTS_URL)
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Not found'))))
          .then((staticGeo: GeoJSON.FeatureCollection) => {
            if (staticGeo.features?.length) source.setData(staticGeo)
            else source.setData({ type: 'FeatureCollection', features: [] })
          })
          .catch(() => source.setData({ type: 'FeatureCollection', features: [] }))
      })
  }, [styleLoaded])

  useEffect(() => {
    const map = mapRef.current
    if (!map?.getSource(REGIONS_SOURCE_ID) || !styleLoaded) return
    const source = map.getSource(REGIONS_SOURCE_ID) as maplibregl.GeoJSONSource
    if (!source) return
    getRegions()
      .then(({ items }) => Promise.all(items.map((r) => getRegion(r.id))))
      .then((regions) => {
        const features: GeoJSON.Feature[] = regions
          .filter((r) => r.geometry)
          .map((r) => ({ type: 'Feature' as const, properties: { name: r.name, id: r.id }, geometry: r.geometry! }))
        source.setData({ type: 'FeatureCollection', features })
      })
      .catch(() => source.setData({ type: 'FeatureCollection', features: [] }))
  }, [styleLoaded])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !styleLoaded) return
    const railwaysVisible = useMapStore.getState().railwaysVisible
    const noScope = !scope
    const level = scope?.level ?? null
    const showClassRoads = roadsVisible && !conditionHeatmapVisible
    const showHeatmap = roadsVisible && conditionHeatmapVisible
    const showNationalRoads = noScope || level === 'region'
    const showDistrictRoads = !!scope && level !== 'region'
    const showNationalRailways = noScope || level === 'region' || level === 'district'

    const setVis = (layerId: string, visible: boolean) => {
      try {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
        }
      } catch {
        // Layer may not exist yet (e.g. after style change)
      }
    }

    // Always keep base road network visible when Roads layer is on,
    // regardless of admin scope (district overlays add extra detail).
    RoadLayer.setVisibility(map, roadsVisible)
    RailwayLayer.setVisibility(map, noScope ? railwaysVisible : false)
    setVis(NATIONAL_ROADS_CASING_LAYER_ID, showNationalRoads && showClassRoads)
    setVis(NATIONAL_ROADS_LAYER_ID, showNationalRoads && showClassRoads)
    setVis(NATIONAL_HEATMAP_LAYER_ID, showNationalRoads && showHeatmap)
    setVis(NATIONAL_FLOOD_LAYER_ID, noScope && roadsVisible && floodRiskVisible)
    setVis(DISTRICT_ROADS_CASING_LAYER_ID, showDistrictRoads && showClassRoads)
    setVis(DISTRICT_LAYER_ID, showDistrictRoads && showClassRoads)
    setVis(DISTRICT_HEATMAP_LAYER_ID, showDistrictRoads && showHeatmap)
    setVis(DISTRICT_FLOOD_LAYER_ID, !!scope && roadsVisible && floodRiskVisible)
    setVis(NATIONAL_RAILWAYS_LAYER_ID, showNationalRailways && railwaysVisible)
    setVis(STRUCTURES_LAYER_ID, structuresVisible)
    setVis(TRAFFIC_LAYER_ID, trafficStationsVisible)
    setVis(RAILWAY_STATIONS_LAYER_ID, railwayStationsVisible)
    setVis(RESERVES_LAYER_ID, roadReservesVisible)

    const boundariesOn = boundariesVisible
    const showRegions = boundariesOn && (noScope || level === 'region')
    const showAllDistricts = boundariesOn
    setVis(REGIONS_FILL_LAYER_ID, showRegions)
    setVis(REGIONS_LINE_LAYER_ID, showRegions)
    setVis(REGIONS_SYMBOL_LAYER_ID, showRegions)
    setVis(ALL_DISTRICTS_FILL_LAYER_ID, showAllDistricts)
    setVis(ALL_DISTRICTS_LINE_LAYER_ID, showAllDistricts)
    setVis(ALL_DISTRICTS_SYMBOL_LAYER_ID, showAllDistricts)

    try {
      if (map.getLayer(NATIONAL_ROADS_LAYER_ID)) {
        map.setFilter(NATIONAL_ROADS_LAYER_ID, noScope ? ROAD_FILTER_MAJOR : ['in', ['get', 'road_class'], ['literal', ['A', 'B', 'C', 'D', 'Urban', 'Village']]])
      }
      if (map.getLayer(NATIONAL_HEATMAP_LAYER_ID)) {
        map.setFilter(NATIONAL_HEATMAP_LAYER_ID, noScope ? ROAD_FILTER_MAJOR : ['in', ['get', 'road_class'], ['literal', ['A', 'B', 'C', 'D', 'Urban', 'Village']]])
      }
    } catch {
      // ignore
    }
  }, [styleLoaded, roadsVisible, scope, conditionHeatmapVisible, floodRiskVisible, structuresVisible, trafficStationsVisible, railwayStationsVisible, roadReservesVisible, boundariesVisible])

  useEffect(() => {
    const map = mapRef.current
    if (!map?.getSource(DISTRICT_SOURCE_ID) || !styleLoaded) return
    const source = map.getSource(DISTRICT_SOURCE_ID) as maplibregl.GeoJSONSource
    const boundarySource = map.getSource(DISTRICT_BOUNDARY_SOURCE_ID) as maplibregl.GeoJSONSource
    if (!source || !boundarySource) return
    if (!scope) {
      source.setData({ type: 'FeatureCollection', features: [] })
      boundarySource.setData({ type: 'FeatureCollection', features: [] })
      if (map.getLayer(DISTRICT_BOUNDARY_LAYER_ID)) {
        map.setLayoutProperty(DISTRICT_BOUNDARY_LAYER_ID, 'visibility', 'none')
      }
      if (map.getLayer(DISTRICT_LAYER_ID)) {
        map.setLayoutProperty(DISTRICT_LAYER_ID, 'visibility', 'none')
      }
      map.fitBounds(UGANDA_BOUNDS, { padding: 40, maxZoom: 12, duration: 600 })
      return
    }
    const scopeId = scope.id
    const level = scope.level

    type BoundaryAndRoads = { geometry: GeoJSON.Geometry | null; geojson: GeoJSON.FeatureCollection; villageCenter?: GeoJSON.Geometry | null }
    let promise: Promise<BoundaryAndRoads>
    const emptyGeo = { type: 'FeatureCollection' as const, features: [] }
    if (level === 'region') {
      promise = Promise.all([
        getRegion(scopeId).catch(() => null),
        getRoadsGeojson({ region_id: scopeId }).catch(() => emptyGeo),
      ]).then(([r, geo]) => ({ geometry: r?.geometry ?? null, geojson: geo }))
    } else if (level === 'district') {
      promise = Promise.all([
        getDistrict(scopeId).catch(() => null),
        getRoadsGeojson({ district_id: scopeId }).catch(() => emptyGeo),
      ]).then(([d, geo]) => ({ geometry: d?.geometry ?? null, geojson: geo }))
    } else if (level === 'county') {
      promise = Promise.all([
        getCounty(scopeId).catch(() => null),
        getRoadsGeojson({ county_id: scopeId }).catch(() => emptyGeo),
      ]).then(([c, geo]) => ({ geometry: c?.geometry ?? null, geojson: geo }))
    } else if (level === 'sub_county') {
      promise = Promise.all([
        getSubCounty(scopeId).catch(() => null),
        getRoadsGeojson({ sub_county_id: scopeId }).catch(() => emptyGeo),
      ]).then(([s, geo]) => ({ geometry: s?.geometry ?? null, geojson: geo }))
    } else if (level === 'parish') {
      promise = Promise.all([
        getParish(scopeId).catch(() => null),
        getRoadsGeojson({ parish_id: scopeId }).catch(() => emptyGeo),
      ]).then(([p, geo]) => ({ geometry: p?.geometry ?? null, geojson: geo }))
    } else {
      promise = getVillage(scopeId)
        .then((v) => {
          if (v.parish_id) {
            return Promise.all([
              getParish(v.parish_id).catch(() => null),
              getRoadsGeojson({ parish_id: v.parish_id }).catch(() => emptyGeo),
            ]).then(([p, geo]) => ({
              geometry: p?.geometry ?? null,
              geojson: geo,
              villageCenter: v.coordinates,
            }))
          }
          return { geometry: null, geojson: emptyGeo, villageCenter: v.coordinates }
        })
        .catch(() => ({ geometry: null, geojson: emptyGeo, villageCenter: null }))
    }

    promise.then((data: BoundaryAndRoads) => {
      const geometry = data.geometry
      const villageCenter = data.villageCenter ?? null
      source.setData(data.geojson)
      if (map.getLayer(DISTRICT_LAYER_ID)) {
        map.setLayoutProperty(DISTRICT_LAYER_ID, 'visibility', roadsVisible ? 'visible' : 'none')
      }
      if (geometry) {
        boundarySource.setData({ type: 'Feature', properties: {}, geometry })
        if (map.getLayer(DISTRICT_BOUNDARY_LAYER_ID)) {
          map.setLayoutProperty(DISTRICT_BOUNDARY_LAYER_ID, 'visibility', 'visible')
        }
        map.fitBounds(getBboxFromGeometry(geometry), { padding: 60, maxZoom: 14, duration: 800 })
      } else if (villageCenter && villageCenter.type === 'Point' && villageCenter.coordinates) {
        const [lng, lat] = villageCenter.coordinates
        boundarySource.setData({ type: 'FeatureCollection', features: [] })
        map.flyTo({ center: [lng, lat], zoom: 14, duration: 800 })
        if (map.getLayer(DISTRICT_BOUNDARY_LAYER_ID)) {
          map.setLayoutProperty(DISTRICT_BOUNDARY_LAYER_ID, 'visibility', 'none')
        }
      } else {
        boundarySource.setData({ type: 'FeatureCollection', features: [] })
        const feats = data.geojson.features || []
        const bbox = getBboxFromFeatures(feats)
        if (bbox) map.fitBounds(bbox, { padding: 60, maxZoom: 14, duration: 800 })
      }
    }).catch(() => {
      source.setData({ type: 'FeatureCollection', features: [] })
      boundarySource.setData({ type: 'FeatureCollection', features: [] })
      RoadLayer.setVisibility(map, roadsVisible)
    })
  }, [styleLoaded, scope, roadsVisible])

  // Load structures when layer is visible
  useEffect(() => {
    const map = mapRef.current
    if (!map?.getSource(STRUCTURES_SOURCE_ID) || !styleLoaded || !structuresVisible) return
    const source = map.getSource(STRUCTURES_SOURCE_ID) as maplibregl.GeoJSONSource
    if (!source) return
    const scopeId = scope?.level === 'district' ? scope.id : undefined
    getStructuresGeojson({ district_id: scopeId }).then((geo) => source.setData(geo)).catch(() => source.setData({ type: 'FeatureCollection', features: [] }))
  }, [styleLoaded, structuresVisible, scope])

  // Load traffic stations and road reserves when layers visible
  useEffect(() => {
    const map = mapRef.current
    if (!styleLoaded || !map) return
    const districtId = scope?.level === 'district' ? scope.id : undefined
    if (trafficStationsVisible && map.getSource(TRAFFIC_SOURCE_ID)) {
      const src = map.getSource(TRAFFIC_SOURCE_ID) as maplibregl.GeoJSONSource
      getTrafficStationsGeojson({ district_id: districtId }).then((g) => src.setData(g)).catch(() => src.setData({ type: 'FeatureCollection', features: [] }))
    }
    if (railwayStationsVisible && map.getSource(RAILWAY_STATIONS_SOURCE_ID)) {
      const src = map.getSource(RAILWAY_STATIONS_SOURCE_ID) as maplibregl.GeoJSONSource
      getRailwayStationsGeojson({ district_id: districtId }).then((g) => src.setData(g)).catch(() => src.setData({ type: 'FeatureCollection', features: [] }))
    }
    if (roadReservesVisible && map.getSource(RESERVES_SOURCE_ID)) {
      const src = map.getSource(RESERVES_SOURCE_ID) as maplibregl.GeoJSONSource
      getRoadReservesGeojson({ district_id: districtId }).then((g) => src.setData(g)).catch(() => src.setData({ type: 'FeatureCollection', features: [] }))
    }
  }, [styleLoaded, trafficStationsVisible, railwayStationsVisible, roadReservesVisible, scope])

  // Apply pending zoom from search (fitBounds + open segment panel)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !styleLoaded || !pendingZoom) return
    const { bbox, segmentId } = pendingZoom
    map.fitBounds(bbox, { padding: 80, maxZoom: 14, duration: 800 })
    if (segmentId) useMapStore.getState().setSelectedRoadSegmentId(segmentId)
    setPendingZoom(null)
  }, [styleLoaded, pendingZoom, setPendingZoom])

  // Basemap style switch (Mapbox styles require VITE_MAPBOX_TOKEN). setStyle triggers 'load' and re-adds our layers.
  const lastBasemapRef = useRef<string>('default')
  useEffect(() => {
    const map = mapRef.current
    if (!map || !styleLoaded) return
    const url = basemapStyle === 'satellite' && MAPBOX_SATELLITE_STYLE
      ? MAPBOX_SATELLITE_STYLE
      : basemapStyle === 'terrain' && MAPBOX_TERRAIN_STYLE
        ? MAPBOX_TERRAIN_STYLE
        : DEFAULT_STYLE
    if (lastBasemapRef.current === basemapStyle) return
    lastBasemapRef.current = basemapStyle
    setStyleLoaded(false)
    map.setStyle(url)
  }, [styleLoaded, basemapStyle])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}
