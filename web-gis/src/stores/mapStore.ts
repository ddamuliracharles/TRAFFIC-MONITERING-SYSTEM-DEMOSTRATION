import { create } from 'zustand'

export type AdminScopeLevel = 'region' | 'district' | 'county' | 'sub_county' | 'parish' | 'village'

export type MapInstance = import('maplibre-gl').Map | null

export interface MapState {
  mapInstance: MapInstance
  setMapInstance: (m: MapInstance) => void
  selectedRegionId: string | null
  selectedDistrictId: string | null
  selectedCountyId: string | null
  selectedSubCountyId: string | null
  selectedParishId: string | null
  selectedVillageId: string | null
  setSelectedRegionId: (id: string | null) => void
  setSelectedDistrictId: (id: string | null) => void
  /** Set district and its parent region (e.g. when selecting district from dropdown so region matches). */
  setDistrictWithRegion: (districtId: string, regionId: string) => void
  setSelectedCountyId: (id: string | null) => void
  setSelectedSubCountyId: (id: string | null) => void
  setSelectedParishId: (id: string | null) => void
  setSelectedVillageId: (id: string | null) => void
  roadsVisible: boolean
  railwaysVisible: boolean
  boundariesVisible: boolean
  conditionHeatmapVisible: boolean
  floodRiskVisible: boolean
  structuresVisible: boolean
  trafficStationsVisible: boolean
  railwayStationsVisible: boolean
  roadReservesVisible: boolean
  basemapStyle: 'default' | 'satellite' | 'terrain'
  setRoadsVisible: (v: boolean) => void
  setRailwaysVisible: (v: boolean) => void
  setBoundariesVisible: (v: boolean) => void
  setConditionHeatmapVisible: (v: boolean) => void
  setFloodRiskVisible: (v: boolean) => void
  setStructuresVisible: (v: boolean) => void
  setTrafficStationsVisible: (v: boolean) => void
  setRailwayStationsVisible: (v: boolean) => void
  setRoadReservesVisible: (v: boolean) => void
  setBasemapStyle: (v: 'default' | 'satellite' | 'terrain') => void
  selectedRoadSegmentId: string | null
  setSelectedRoadSegmentId: (id: string | null) => void
  /** After search: zoom map to this bbox and optionally open segment panel. */
  pendingZoom: { bbox: [[number, number], [number, number]]; segmentId?: string } | null
  setPendingZoom: (v: { bbox: [[number, number], [number, number]]; segmentId?: string } | null) => void
  searchOpen: boolean
  setSearchOpen: (v: boolean) => void
  aboutOpen: boolean
  setAboutOpen: (v: boolean) => void
}

/** Deepest selected admin unit for map zoom and stats. */
export function getScope(state: MapState): { level: AdminScopeLevel; id: string } | null {
  if (state.selectedVillageId) return { level: 'village', id: state.selectedVillageId }
  if (state.selectedParishId) return { level: 'parish', id: state.selectedParishId }
  if (state.selectedSubCountyId) return { level: 'sub_county', id: state.selectedSubCountyId }
  if (state.selectedCountyId) return { level: 'county', id: state.selectedCountyId }
  if (state.selectedDistrictId) return { level: 'district', id: state.selectedDistrictId }
  if (state.selectedRegionId) return { level: 'region', id: state.selectedRegionId }
  return null
}

export const useMapStore = create<MapState>((set) => ({
  mapInstance: null,
  setMapInstance: (m) => set({ mapInstance: m }),

  selectedRegionId: null,
  selectedDistrictId: null,
  selectedCountyId: null,
  selectedSubCountyId: null,
  selectedParishId: null,
  selectedVillageId: null,

  setSelectedRegionId: (id) =>
    set({
      selectedRegionId: id,
      selectedDistrictId: null,
      selectedCountyId: null,
      selectedSubCountyId: null,
      selectedParishId: null,
      selectedVillageId: null,
    }),

  setSelectedDistrictId: (id) =>
    set({
      selectedDistrictId: id,
      selectedCountyId: null,
      selectedSubCountyId: null,
      selectedParishId: null,
      selectedVillageId: null,
    }),
  setDistrictWithRegion: (districtId, regionId) =>
    set({
      selectedRegionId: regionId,
      selectedDistrictId: districtId,
      selectedCountyId: null,
      selectedSubCountyId: null,
      selectedParishId: null,
      selectedVillageId: null,
    }),

  setSelectedCountyId: (id) =>
    set({
      selectedCountyId: id,
      selectedSubCountyId: null,
      selectedParishId: null,
      selectedVillageId: null,
    }),

  setSelectedSubCountyId: (id) =>
    set({
      selectedSubCountyId: id,
      selectedParishId: null,
      selectedVillageId: null,
    }),

  setSelectedParishId: (id) =>
    set({
      selectedParishId: id,
      selectedVillageId: null,
    }),

  setSelectedVillageId: (id) => set({ selectedVillageId: id }),

  roadsVisible: true,
  railwaysVisible: true,
  boundariesVisible: true,
  conditionHeatmapVisible: false,
  floodRiskVisible: false,
  structuresVisible: false,
  trafficStationsVisible: false,
  railwayStationsVisible: false,
  roadReservesVisible: false,
  basemapStyle: 'default',
  setRoadsVisible: (v) => set({ roadsVisible: v }),
  setRailwaysVisible: (v) => set({ railwaysVisible: v }),
  setBoundariesVisible: (v) => set({ boundariesVisible: v }),
  setConditionHeatmapVisible: (v) => set({ conditionHeatmapVisible: v }),
  setFloodRiskVisible: (v) => set({ floodRiskVisible: v }),
  setStructuresVisible: (v) => set({ structuresVisible: v }),
  setTrafficStationsVisible: (v) => set({ trafficStationsVisible: v }),
  setRailwayStationsVisible: (v) => set({ railwayStationsVisible: v }),
  setRoadReservesVisible: (v) => set({ roadReservesVisible: v }),
  setBasemapStyle: (v) => set({ basemapStyle: v }),
  selectedRoadSegmentId: null,
  setSelectedRoadSegmentId: (id) => set({ selectedRoadSegmentId: id }),
  pendingZoom: null,
  setPendingZoom: (v) => set({ pendingZoom: v }),
  searchOpen: false,
  setSearchOpen: (v) => set({ searchOpen: v }),
  aboutOpen: false,
  setAboutOpen: (v) => set({ aboutOpen: v }),
}))
