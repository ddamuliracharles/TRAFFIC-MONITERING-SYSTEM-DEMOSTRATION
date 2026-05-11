import { getAuthToken } from '../stores/authStore'
import { useApiErrorStore } from '../stores/apiErrorStore'

const API_URL = import.meta.env.VITE_API_URL || ''

export async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_URL}${path}`
  const token = getAuthToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string>),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`
  try {
    const res = await fetch(url, { ...options, headers })
    if (!res.ok) {
      const msg = res.status === 503 ? 'Backend offline — start the server.' : await res.text().catch(() => res.statusText)
      useApiErrorStore.getState().setError(typeof msg === 'string' && msg.length < 200 ? msg : 'Backend offline — start the server.')
      throw new Error(typeof msg === 'string' ? msg : 'Request failed')
    }
    return res.json()
  } catch (err) {
    if (err instanceof TypeError && err.message === 'Failed to fetch') {
      useApiErrorStore.getState().setError('Backend offline — start the server.')
    }
    throw err
  }
}

export interface Region {
  id: string
  name: string
}

export interface District {
  id: string
  name: string
  district_code: string | null
  region_id: string | null
}

export interface County {
  id: string
  name: string
  district_id: string | null
}

export interface SubCounty {
  id: string
  name: string
  county_id: string | null
  sub_county_type?: string | null
}

export interface Parish {
  id: string
  name: string
  sub_county_id: string | null
}

export interface Village {
  id: string
  name: string
  parish_id: string | null
}

export async function getRegions(): Promise<{ items: Region[] }> {
  return fetchApi('/api/v1/regions')
}

export async function getRegion(regionId: string): Promise<{ id: string; name: string; geometry: GeoJSON.Geometry | null }> {
  return fetchApi(`/api/v1/regions/${regionId}`)
}

export async function getRegionRoads(regionId: string, limit = 1000): Promise<{ items: RoadSegment[] }> {
  return fetchApi(`/api/v1/regions/${regionId}/roads?limit=${limit}`)
}

export async function getRegionStatistics(regionId: string): Promise<DistrictStatistics & { region_id: string }> {
  return fetchApi(`/api/v1/regions/${regionId}/statistics`)
}

export interface RoadSegment {
  id: string
  road_id: string
  segment_code: string
  road_name: string | null
  road_number: string | null
  road_class: string
  ownership: string | null
  length_m: number | null
  surface_type: string | null
  district_id: string | null
  district_name: string | null
  geometry: GeoJSON.Geometry
}

export async function getDistricts(regionId?: string): Promise<{ items: District[] }> {
  const q =
    typeof regionId === 'string' && regionId.length > 0 ? `?region_id=${regionId}` : ''
  return fetchApi(`/api/v1/districts${q}`)
}

export async function getDistrictsGeojson(): Promise<GeoJSON.FeatureCollection> {
  return fetchApi('/api/v1/districts/geojson')
}

export async function getCounties(districtId?: string): Promise<{ items: County[] }> {
  const q = typeof districtId === 'string' && districtId.length > 0 ? `?district_id=${districtId}` : ''
  return fetchApi(`/api/v1/counties${q}`)
}

export async function getCounty(countyId: string): Promise<{ id: string; name: string; district_id: string | null; geometry: GeoJSON.Geometry | null }> {
  return fetchApi(`/api/v1/counties/${countyId}`)
}

export async function getCountyRoads(countyId: string, limit = 500): Promise<{ items: RoadSegment[] }> {
  return fetchApi(`/api/v1/counties/${countyId}/roads?limit=${limit}`)
}

export async function getCountyStatistics(countyId: string): Promise<DistrictStatistics & { county_id: string }> {
  return fetchApi(`/api/v1/counties/${countyId}/statistics`)
}

export async function getSubCounties(countyId?: string): Promise<{ items: SubCounty[] }> {
  const q = typeof countyId === 'string' && countyId.length > 0 ? `?county_id=${countyId}` : ''
  return fetchApi(`/api/v1/sub-counties${q}`)
}

export async function getSubCounty(subCountyId: string): Promise<{ id: string; name: string; county_id: string | null; geometry: GeoJSON.Geometry | null }> {
  return fetchApi(`/api/v1/sub-counties/${subCountyId}`)
}

export async function getSubCountyRoads(subCountyId: string, limit = 500): Promise<{ items: RoadSegment[] }> {
  return fetchApi(`/api/v1/sub-counties/${subCountyId}/roads?limit=${limit}`)
}

export async function getSubCountyStatistics(subCountyId: string): Promise<DistrictStatistics & { sub_county_id: string }> {
  return fetchApi(`/api/v1/sub-counties/${subCountyId}/statistics`)
}

export async function getParishes(subCountyId?: string): Promise<{ items: Parish[] }> {
  const q = typeof subCountyId === 'string' && subCountyId.length > 0 ? `?sub_county_id=${subCountyId}` : ''
  return fetchApi(`/api/v1/parishes${q}`)
}

export async function getParish(parishId: string): Promise<{ id: string; name: string; sub_county_id: string | null; geometry: GeoJSON.Geometry | null }> {
  return fetchApi(`/api/v1/parishes/${parishId}`)
}

export async function getParishRoads(parishId: string, limit = 500): Promise<{ items: RoadSegment[] }> {
  return fetchApi(`/api/v1/parishes/${parishId}/roads?limit=${limit}`)
}

export async function getParishStatistics(parishId: string): Promise<DistrictStatistics & { parish_id: string }> {
  return fetchApi(`/api/v1/parishes/${parishId}/statistics`)
}

export async function getVillages(parishId?: string): Promise<{ items: Village[] }> {
  const q = typeof parishId === 'string' && parishId.length > 0 ? `?parish_id=${parishId}` : ''
  return fetchApi(`/api/v1/villages${q}`)
}

export async function getVillage(villageId: string): Promise<{ id: string; name: string; parish_id: string | null; coordinates: GeoJSON.Geometry | null }> {
  return fetchApi(`/api/v1/villages/${villageId}`)
}

export async function getRoad(segmentId: string): Promise<RoadSegment & Record<string, unknown>> {
  return fetchApi(`/api/v1/roads/${segmentId}`)
}

export async function updateRoad(
  segmentId: string,
  body: Partial<Pick<RoadSegment, 'road_name' | 'road_number' | 'road_class' | 'ownership' | 'surface_type'>>
): Promise<RoadSegment & Record<string, unknown>> {
  return fetchApi(`/api/v1/roads/${segmentId}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

/** List road segments (national or filtered). Use for map display. */
export async function getRoads(params?: { limit?: number; offset?: number }): Promise<{
  items: RoadSegment[]
  limit: number
  offset: number
}> {
  const limit = params?.limit ?? 1000
  const offset = params?.offset ?? 0
  return fetchApi(`/api/v1/roads?limit=${limit}&offset=${offset}`)
}

/** GeoJSON FeatureCollection of road segments for map. Supports district_id, region_id, county_id, sub_county_id, parish_id, bbox. */
export async function getRoadsGeojson(params?: {
  district_id?: string
  region_id?: string
  county_id?: string
  sub_county_id?: string
  parish_id?: string
  bbox?: string
  limit?: number
}): Promise<GeoJSON.FeatureCollection> {
  const search = new URLSearchParams()
  if (params?.district_id) search.set('district_id', params.district_id)
  if (params?.region_id) search.set('region_id', params.region_id)
  if (params?.county_id) search.set('county_id', params.county_id)
  if (params?.sub_county_id) search.set('sub_county_id', params.sub_county_id)
  if (params?.parish_id) search.set('parish_id', params.parish_id)
  if (params?.bbox) search.set('bbox', params.bbox)
  search.set('limit', String(params?.limit ?? 5000))
  return fetchApi(`/api/v1/roads/geojson?${search}`)
}

/** GeoJSON FeatureCollection of railway segments for map. */
export async function getRailwaysGeojson(params?: { district_id?: string; bbox?: string; limit?: number }): Promise<GeoJSON.FeatureCollection> {
  const search = new URLSearchParams()
  if (params?.district_id) search.set('district_id', params.district_id)
  if (params?.bbox) search.set('bbox', params.bbox)
  search.set('limit', String(params?.limit ?? 2000))
  return fetchApi(`/api/v1/railways/geojson?${search}`)
}

/** GeoJSON FeatureCollection of structures (bridges, culverts) for map. */
export async function getStructuresGeojson(params?: { district_id?: string; bbox?: string; limit?: number }): Promise<GeoJSON.FeatureCollection> {
  const search = new URLSearchParams()
  if (params?.district_id) search.set('district_id', params.district_id)
  if (params?.bbox) search.set('bbox', params.bbox)
  search.set('limit', String(params?.limit ?? 1000))
  return fetchApi(`/api/v1/structures/geojson?${search}`)
}

/** GeoJSON FeatureCollection of traffic count stations. */
export async function getTrafficStationsGeojson(params?: { district_id?: string; limit?: number }): Promise<GeoJSON.FeatureCollection> {
  const search = new URLSearchParams()
  if (params?.district_id) search.set('district_id', params.district_id)
  search.set('limit', String(params?.limit ?? 500))
  return fetchApi(`/api/v1/traffic-stations/geojson?${search}`)
}

/** GeoJSON FeatureCollection of railway stations (points). */
export async function getRailwayStationsGeojson(params?: { district_id?: string; limit?: number }): Promise<GeoJSON.FeatureCollection> {
  const search = new URLSearchParams()
  if (params?.district_id) search.set('district_id', params.district_id)
  search.set('limit', String(params?.limit ?? 500))
  return fetchApi(`/api/v1/railway-stations/geojson?${search}`)
}

/** GeoJSON FeatureCollection of road reserves (right-of-way). */
export async function getRoadReservesGeojson(params?: { district_id?: string; limit?: number }): Promise<GeoJSON.FeatureCollection> {
  const search = new URLSearchParams()
  if (params?.district_id) search.set('district_id', params.district_id)
  search.set('limit', String(params?.limit ?? 500))
  return fetchApi(`/api/v1/road-reserves/geojson?${search}`)
}

export interface SearchRoad {
  id: string
  road_name: string | null
  road_number: string | null
  segment_code: string
  district_name: string | null
  region_name: string | null
  bbox_geojson?: GeoJSON.Geometry
}

export interface SearchPlace {
  id: string
  name: string
  type: string
  district_name?: string | null
  region_name?: string | null
  parish_name?: string | null
  bbox_geojson?: GeoJSON.Geometry
}

export async function searchApi(q: string, limit = 10): Promise<{ roads: SearchRoad[]; places: SearchPlace[] }> {
  return fetchApi(`/api/v1/search?q=${encodeURIComponent(q)}&limit=${limit}`)
}

export interface BacklogItem {
  id: string
  segment_code: string
  road_name: string | null
  road_class: string
  length_m: number | null
  district_name: string | null
  pci_score: number | null
  survey_date: string | null
  priority_score?: number
}

export async function getMaintenanceBacklog(params?: { district_id?: string; road_class?: string; limit?: number; offset?: number }): Promise<{ items: BacklogItem[]; total: number; critical_count: number }> {
  const sp = new URLSearchParams()
  if (params?.district_id) sp.set('district_id', params.district_id)
  if (params?.road_class) sp.set('road_class', params.road_class)
  sp.set('limit', String(params?.limit ?? 100))
  sp.set('offset', String(params?.offset ?? 0))
  return fetchApi(`/api/v1/maintenance/backlog?${sp}`)
}

export interface InterventionItem {
  id: string
  segment_id: string
  intervention_type: string | null
  intervention_subtype: string | null
  start_date: string | null
  completion_date: string | null
  contractor_name: string | null
  contract_value_ugx: number | null
  actual_cost_ugx: number | null
  funding_source: string | null
  works_description: string | null
  pre_works_pci: number | null
  post_works_pci: number | null
  supervising_engineer: string | null
  status: string
  created_at: string | null
  segment_code?: string | null
  road_name?: string | null
  district_name?: string | null
}

export async function listInterventions(params?: { segment_id?: string; district_id?: string; year?: number; limit?: number; offset?: number }): Promise<{ items: InterventionItem[]; total: number; limit: number; offset: number }> {
  const sp = new URLSearchParams()
  if (params?.segment_id) sp.set('segment_id', params.segment_id)
  if (params?.district_id) sp.set('district_id', params.district_id)
  if (params?.year != null) sp.set('year', String(params.year))
  sp.set('limit', String(params?.limit ?? 100))
  sp.set('offset', String(params?.offset ?? 0))
  return fetchApi(`/api/v1/maintenance?${sp}`)
}

export async function createIntervention(body: {
  segment_id: string
  intervention_type?: string | null
  intervention_subtype?: string | null
  start_date?: string | null
  completion_date?: string | null
  contractor_name?: string | null
  contract_value_ugx?: number | null
  actual_cost_ugx?: number | null
  funding_source?: string | null
  works_description?: string | null
  pre_works_pci?: number | null
  post_works_pci?: number | null
  supervising_engineer?: string | null
  status?: string
}): Promise<InterventionItem> {
  return fetchApi('/api/v1/maintenance', { method: 'POST', body: JSON.stringify(body) })
}

export async function updateIntervention(interventionId: string, body: Partial<InterventionItem>): Promise<InterventionItem> {
  return fetchApi(`/api/v1/maintenance/${interventionId}`, { method: 'PATCH', body: JSON.stringify(body) })
}

export async function postMaintenanceEstimate(body: { segment_id: string; intervention_type: string; length_km?: number; width_factor?: number }): Promise<{ total_ugx: number; length_km: number; unit_rate_per_km: number; total_usd_approx: number }> {
  return fetchApi('/api/v1/maintenance/estimate', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export interface WorkOrderItem {
  id: string
  segment_id: string
  intervention_type: string | null
  estimated_cost_ugx: number | null
  contractor_name: string | null
  start_date: string | null
  end_date: string | null
  funding_source: string | null
  supervising_engineer: string | null
  status: string
  created_at: string | null
  updated_at: string | null
  segment_code?: string | null
  road_name?: string | null
  road_class?: string | null
  district_name?: string | null
}

export async function listWorkOrders(params?: { district_id?: string; segment_id?: string; status?: string; limit?: number; offset?: number }): Promise<{ items: WorkOrderItem[]; total: number; limit: number; offset: number }> {
  const sp = new URLSearchParams()
  if (params?.district_id) sp.set('district_id', params.district_id)
  if (params?.segment_id) sp.set('segment_id', params.segment_id)
  if (params?.status) sp.set('status', params.status)
  sp.set('limit', String(params?.limit ?? 100))
  sp.set('offset', String(params?.offset ?? 0))
  return fetchApi(`/api/v1/maintenance/work-orders?${sp}`)
}

export async function createWorkOrder(body: {
  segment_id: string
  intervention_type?: string | null
  estimated_cost_ugx?: number | null
  contractor_name?: string | null
  start_date?: string | null
  end_date?: string | null
  funding_source?: string | null
  supervising_engineer?: string | null
  status?: string
}): Promise<WorkOrderItem> {
  return fetchApi('/api/v1/maintenance/work-orders', { method: 'POST', body: JSON.stringify(body) })
}

export async function getWorkOrder(workOrderId: string): Promise<WorkOrderItem & { length_m?: number | null }> {
  return fetchApi(`/api/v1/maintenance/work-orders/${workOrderId}`)
}

export async function updateWorkOrder(workOrderId: string, body: { status?: string; intervention_type?: string; estimated_cost_ugx?: number; contractor_name?: string; start_date?: string; end_date?: string; funding_source?: string; supervising_engineer?: string }): Promise<WorkOrderItem> {
  return fetchApi(`/api/v1/maintenance/work-orders/${workOrderId}`, { method: 'PATCH', body: JSON.stringify(body) })
}

export interface TrafficCountItem {
  id: string
  segment_id: string
  count_year: number
  aadt: number | null
  pct_motorcycles: number | null
  pct_light_vehicles: number | null
  pct_medium_trucks: number | null
  pct_heavy_trucks: number | null
  count_method: string | null
  count_duration_days: number | null
  segment_code?: string | null
  road_name?: string | null
  district_name?: string | null
}

export async function listTrafficCounts(params?: { segment_id?: string; count_year?: number; limit?: number; offset?: number }): Promise<{ items: TrafficCountItem[]; total: number; limit: number; offset: number }> {
  const sp = new URLSearchParams()
  if (params?.segment_id) sp.set('segment_id', params.segment_id)
  if (params?.count_year != null) sp.set('count_year', String(params.count_year))
  sp.set('limit', String(params?.limit ?? 100))
  sp.set('offset', String(params?.offset ?? 0))
  return fetchApi(`/api/v1/traffic-counts?${sp}`)
}

export async function createTrafficCount(body: {
  segment_id: string
  count_year: number
  aadt?: number | null
  pct_motorcycles?: number | null
  pct_light_vehicles?: number | null
  pct_medium_trucks?: number | null
  pct_heavy_trucks?: number | null
  count_method?: string | null
  count_duration_days?: number | null
}): Promise<TrafficCountItem> {
  return fetchApi('/api/v1/traffic-counts', { method: 'POST', body: JSON.stringify(body) })
}

export interface SurveyItem {
  id: string
  segment_id: string
  survey_date: string
  pci_score: number | null
  iri_value: number | null
  pothole_count: number | null
  pothole_severity: string | null
  rutting_depth_mm: number | null
  cracking_percent: number | null
  edge_failure_percent: number | null
  surface_erosion: string | null
  surveyor_name: string | null
  surveyor_org: string | null
  survey_method: string | null
  survey_notes: string | null
  created_at: string | null
  segment_code?: string | null
  road_name?: string | null
  road_class?: string | null
  district_name?: string | null
}

export interface PendingSurveyItem {
  id: string
  segment_code: string
  road_name: string | null
  road_class: string | null
  length_m: number | null
  district_name: string | null
  last_survey_date: string | null
}

export async function listSurveys(params?: { segment_id?: string; district_id?: string; from_date?: string; to_date?: string; limit?: number; offset?: number }): Promise<{ items: SurveyItem[]; total: number; limit: number; offset: number }> {
  const sp = new URLSearchParams()
  if (params?.segment_id) sp.set('segment_id', params.segment_id)
  if (params?.district_id) sp.set('district_id', params.district_id)
  if (params?.from_date) sp.set('from_date', params.from_date)
  if (params?.to_date) sp.set('to_date', params.to_date)
  sp.set('limit', String(params?.limit ?? 100))
  sp.set('offset', String(params?.offset ?? 0))
  return fetchApi(`/api/v1/surveys?${sp}`)
}

export async function getSurveysPending(params?: { district_id?: string; road_class?: string; days_since_survey?: number; limit?: number; offset?: number }): Promise<{ items: PendingSurveyItem[]; total: number; limit: number; offset: number }> {
  const sp = new URLSearchParams()
  if (params?.district_id) sp.set('district_id', params.district_id)
  if (params?.road_class) sp.set('road_class', params.road_class)
  if (params?.days_since_survey != null) sp.set('days_since_survey', String(params.days_since_survey))
  sp.set('limit', String(params?.limit ?? 100))
  sp.set('offset', String(params?.offset ?? 0))
  return fetchApi(`/api/v1/surveys/pending?${sp}`)
}

export async function createSurvey(body: {
  segment_id: string
  survey_date: string
  pci_score?: number | null
  iri_value?: number | null
  pothole_count?: number | null
  pothole_severity?: string | null
  rutting_depth_mm?: number | null
  cracking_percent?: number | null
  edge_failure_percent?: number | null
  surface_erosion?: string | null
  surveyor_name?: string | null
  surveyor_org?: string | null
  survey_method?: string | null
  survey_notes?: string | null
}): Promise<SurveyItem> {
  return fetchApi('/api/v1/surveys', { method: 'POST', body: JSON.stringify(body) })
}

export async function getSurvey(surveyId: string): Promise<SurveyItem & { road_number?: string | null; length_m?: number | null }> {
  return fetchApi(`/api/v1/surveys/${surveyId}`)
}

export interface BudgetOverview {
  year: number
  total_budget_ugx: number
  total_spent_ugx: number
  remaining_ugx: number
  by_district: Array<{ district_id: string; district_name: string; allocated_ugx: number; spent_ugx: number }>
  by_funding_source: Array<{ funding_source: string; spent_ugx: number }>
}

export async function getBudgetOverview(year: number): Promise<BudgetOverview> {
  return fetchApi(`/api/v1/budget/overview?year=${year}`)
}

export interface ExpenditureItem {
  id: string
  segment_id: string
  intervention_type: string | null
  contract_value_ugx: number | null
  actual_cost_ugx: number | null
  funding_source: string | null
  start_date: string | null
  completion_date: string | null
  segment_code: string | null
  road_name: string | null
  district_name: string | null
}

export async function getBudgetExpenditure(params?: { year?: number; district_id?: string; limit?: number; offset?: number }): Promise<{ items: ExpenditureItem[]; total: number }> {
  const sp = new URLSearchParams()
  if (params?.year != null) sp.set('year', String(params.year))
  if (params?.district_id) sp.set('district_id', params.district_id)
  sp.set('limit', String(params?.limit ?? 50))
  sp.set('offset', String(params?.offset ?? 0))
  return fetchApi(`/api/v1/budget/expenditure?${sp}`)
}

export interface GapItem {
  district_id: string
  district_name: string
  allocated_ugx: number
  spent_ugx: number
  remaining_ugx: number
  gap_percent: number
}

export async function getBudgetGap(year: number): Promise<{ year: number; items: GapItem[] }> {
  return fetchApi(`/api/v1/budget/gap?year=${year}`)
}

export interface BenchmarkingItem {
  intervention_type: string
  road_class: string
  total_ugx: number
  total_km: number
  cost_per_km_ugx: number
  national_avg_per_km_ugx: number
  pct_above_national: number
  flag_high: boolean
}

export async function getBudgetBenchmarking(year: number): Promise<{ year: number; items: BenchmarkingItem[] }> {
  return fetchApi(`/api/v1/budget/benchmarking?year=${year}`)
}

export interface HealthResponse {
  status: string
  database?: string
  road_count?: number
  railway_count?: number
  last_updated?: string | null
}

export async function getHealth(): Promise<HealthResponse> {
  const url = `${import.meta.env.VITE_API_URL || ''}/api/v1/health`
  const token = getAuthToken()
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error(await res.text().catch(() => res.statusText))
  return res.json()
}

export interface LoginResponse {
  access_token: string
  token_type: string
  user: { id: string; email: string; name: string; role: string; district_id: string | null }
}

export async function loginApi(email: string, password: string): Promise<LoginResponse> {
  return fetchApi('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export interface UserListItem {
  id: string
  email: string
  name: string | null
  role: string
  district_id: string | null
  active: boolean
  created_at: string | null
}

export async function getUsers(params?: { limit?: number; offset?: number }): Promise<{ items: UserListItem[]; total: number }> {
  const sp = new URLSearchParams()
  sp.set('limit', String(params?.limit ?? 100))
  sp.set('offset', String(params?.offset ?? 0))
  return fetchApi(`/api/v1/users?${sp}`)
}

export async function createUser(body: { email: string; password: string; name?: string; role?: string; district_id?: string; active?: boolean }): Promise<UserListItem> {
  return fetchApi('/api/v1/users', { method: 'POST', body: JSON.stringify(body) })
}

export async function updateUser(userId: string, body: { name?: string; role?: string; district_id?: string | null; active?: boolean; password?: string }): Promise<UserListItem> {
  return fetchApi(`/api/v1/users/${userId}`, { method: 'PATCH', body: JSON.stringify(body) })
}

export interface RailwaySegment {
  id: string
  line_name: string | null
  segment_code: string
  gauge_mm: number | null
  track_type: string | null
  operational_status: string | null
  ownership: string | null
  geometry: GeoJSON.Geometry
}

/** List railway segments for map display. */
export async function getRailways(params?: { limit?: number }): Promise<{
  items: RailwaySegment[]
}> {
  const limit = params?.limit ?? 500
  const res = await fetchApi<{ items: RailwaySegment[] }>(
    `/api/v1/railways?limit=${limit}`
  )
  return res
}

export interface DistrictDetail {
  id: string
  name: string
  district_code: string | null
  region_id: string | null
  geometry: GeoJSON.Geometry | null
}

export interface DistrictStatistics {
  district_id: string
  total_segments: number
  total_length_m: number
  by_road_class: Array<{ road_class: string; count: number; length_m: number }>
}

/** Full admin stats for the Key Stats panel (by_road_class, by_surface, condition, structures, railways, last_data_update). */
export interface AdminStats {
  level: string
  scope_id: string | null
  total_segments: number
  total_length_m: number
  by_road_class: Array<{ road_class: string; label: string; count: number; length_m: number }>
  by_surface: { paved_km: number; paved_pct: number; unpaved_km: number; unpaved_pct: number }
  condition: { avg_pci: number; good_pct: number; fair_pct: number; poor_pct: number; surveyed_count: number }
  structures: { bridges: number; culverts: number }
  railways: { total_km: number; operational_km: number }
  last_data_update: string | null
}

export async function getAdminStats(level: string, id?: string | null): Promise<AdminStats> {
  const params = new URLSearchParams({ level })
  if (id) params.set('id', id)
  return fetchApi(`/api/v1/admin-stats?${params}`)
}

export async function getDistrict(districtId: string): Promise<DistrictDetail> {
  return fetchApi(`/api/v1/districts/${districtId}`)
}

export async function getDistrictStatistics(
  districtId: string
): Promise<DistrictStatistics> {
  return fetchApi(`/api/v1/districts/${districtId}/statistics`)
}

export async function getDistrictRoads(
  districtId: string,
  limit = 500
): Promise<{ items: RoadSegment[] }> {
  return fetchApi(`/api/v1/districts/${districtId}/roads?limit=${limit}`)
}
