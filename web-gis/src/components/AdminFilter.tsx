import { useQuery } from 'react-query'
import {
  getRegions,
  getDistricts,
  getCounties,
  getSubCounties,
  getParishes,
  getVillages,
} from '../api/client'
import { useMapStore } from '../stores/mapStore'
import styles from './AdminFilter.module.css'

function buildBreadcrumb(
  regions: { id: string; name: string }[],
  districts: { id: string; name: string; region_id?: string }[],
  counties: { id: string; name: string }[],
  subCounties: { id: string; name: string }[],
  parishes: { id: string; name: string }[],
  villages: { id: string; name: string }[],
  selectedRegionId: string | null,
  selectedDistrictId: string | null,
  selectedCountyId: string | null,
  selectedSubCountyId: string | null,
  selectedParishId: string | null,
  selectedVillageId: string | null
): string {
  const parts: string[] = []
  if (selectedRegionId) {
    const r = regions.find((x) => x.id === selectedRegionId)
    if (r) parts.push(r.name)
  }
  if (selectedDistrictId) {
    const d = districts.find((x) => x.id === selectedDistrictId)
    if (d) parts.push(d.name)
  }
  if (selectedCountyId) {
    const c = counties.find((x) => x.id === selectedCountyId)
    if (c) parts.push(c.name)
  }
  if (selectedSubCountyId) {
    const s = subCounties.find((x) => x.id === selectedSubCountyId)
    if (s) parts.push(s.name)
  }
  if (selectedParishId) {
    const p = parishes.find((x) => x.id === selectedParishId)
    if (p) parts.push(p.name)
  }
  if (selectedVillageId) {
    const v = villages.find((x) => x.id === selectedVillageId)
    if (v) parts.push(v.name)
  }
  return parts.join(' → ')
}

export function AdminFilter() {
  const {
    selectedRegionId,
    selectedDistrictId,
    selectedCountyId,
    selectedSubCountyId,
    selectedParishId,
    selectedVillageId,
    setSelectedRegionId,
    setSelectedDistrictId,
    setDistrictWithRegion,
    setSelectedCountyId,
    setSelectedSubCountyId,
    setSelectedParishId,
    setSelectedVillageId,
  } = useMapStore()

  const { data: regionsData, isLoading: regionsLoading, isError: regionsError } = useQuery(
    'regions',
    () => getRegions(),
    { retry: false }
  )
  const { data: districtsData, isLoading: districtsLoading } = useQuery(
    ['districts', selectedRegionId],
    () => getDistricts(selectedRegionId ?? undefined),
    { retry: false, enabled: !regionsError }
  )
  const { data: countiesData, isLoading: countiesLoading } = useQuery(
    ['counties', selectedDistrictId],
    () => getCounties(selectedDistrictId ?? undefined),
    { retry: false, enabled: !regionsError }
  )
  const { data: subCountiesData, isLoading: subCountiesLoading } = useQuery(
    ['sub-counties', selectedCountyId],
    () => getSubCounties(selectedCountyId ?? undefined),
    { retry: false, enabled: !regionsError }
  )
  const { data: parishesData, isLoading: parishesLoading } = useQuery(
    ['parishes', selectedSubCountyId],
    () => getParishes(selectedSubCountyId ?? undefined),
    { retry: false, enabled: !regionsError }
  )
  const { data: villagesData, isLoading: villagesLoading } = useQuery(
    ['villages', selectedParishId],
    () => getVillages(selectedParishId ?? undefined),
    { retry: false, enabled: !regionsError }
  )

  const regions = regionsData?.items ?? []
  const districts = districtsData?.items ?? []
  const counties = countiesData?.items ?? []
  const subCounties = subCountiesData?.items ?? []
  const parishes = parishesData?.items ?? []
  const villages = villagesData?.items ?? []

  const clearAll = () => {
    setSelectedRegionId(null)
    setSelectedDistrictId(null)
    setSelectedCountyId(null)
    setSelectedSubCountyId(null)
    setSelectedParishId(null)
    setSelectedVillageId(null)
  }

  const hasSelection = !!(selectedRegionId || selectedDistrictId || selectedCountyId || selectedSubCountyId || selectedParishId || selectedVillageId)
  const breadcrumb = buildBreadcrumb(regions, districts, counties, subCounties, parishes, villages, selectedRegionId, selectedDistrictId, selectedCountyId, selectedSubCountyId, selectedParishId, selectedVillageId)

  return (
    <div className={styles.wrap}>
      {regionsError && (
        <span className={styles.error} title="Start backend and DB (see backend/README.md)">
          No data — start backend and DB
        </span>
      )}
      {!regionsError && !regionsLoading && regions.length === 0 && (
        <span className={styles.error} title="Run seed script to load demo data">
          No regions — run: <code className={styles.code}>cd backend && python scripts/seed_demo_data.py</code>
        </span>
      )}
      <label className={styles.label} title="Filter map by region">
        <span className={styles.labelText}>Region</span>
        <select
          value={selectedRegionId ?? ''}
          onChange={(e) => setSelectedRegionId(e.target.value || null)}
          disabled={regionsLoading}
          className={`${styles.select} ${selectedRegionId ? styles.selectActive : ''}`}
          title="Select a region to zoom the map"
        >
          <option value="">All</option>
          {regions.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
      </label>
      <label className={styles.label} title="Filter map by district">
        <span className={styles.labelText}>District</span>
        <select
          value={selectedDistrictId ?? ''}
          onChange={(e) => {
            const val = e.target.value || null
            const d = districts.find((x) => x.id === val)
            if (val && d?.region_id) setDistrictWithRegion(val, d.region_id)
            else setSelectedDistrictId(val)
          }}
          disabled={districtsLoading}
          className={`${styles.select} ${selectedDistrictId ? styles.selectActive : ''}`}
          title="Select a district to zoom the map"
        >
          <option value="">All</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </label>
      <label className={styles.label} title="Filter by county">
        <span className={styles.labelText}>County</span>
        <select
          value={selectedCountyId ?? ''}
          onChange={(e) => setSelectedCountyId(e.target.value || null)}
          disabled={countiesLoading}
          className={`${styles.select} ${selectedCountyId ? styles.selectActive : ''}`}
          title="Select a county"
        >
          <option value="">All</option>
          {counties.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      <label className={styles.label} title="Filter by sub-county">
        <span className={styles.labelText}>Sub-county</span>
        <select
          value={selectedSubCountyId ?? ''}
          onChange={(e) => setSelectedSubCountyId(e.target.value || null)}
          disabled={subCountiesLoading}
          className={`${styles.select} ${selectedSubCountyId ? styles.selectActive : ''}`}
          title="Select a sub-county"
        >
          <option value="">All</option>
          {subCounties.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </label>
      <label className={styles.label} title="Filter by parish">
        <span className={styles.labelText}>Parish</span>
        <select
          value={selectedParishId ?? ''}
          onChange={(e) => setSelectedParishId(e.target.value || null)}
          disabled={parishesLoading}
          className={`${styles.select} ${selectedParishId ? styles.selectActive : ''}`}
          title="Select a parish"
        >
          <option value="">All</option>
          {parishes.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </label>
      <label className={styles.label} title="Filter by village">
        <span className={styles.labelText}>Village</span>
        <select
          value={selectedVillageId ?? ''}
          onChange={(e) => setSelectedVillageId(e.target.value || null)}
          disabled={villagesLoading}
          className={`${styles.select} ${selectedVillageId ? styles.selectActive : ''}`}
          title="Select a village"
        >
          <option value="">All</option>
          {villages.map((v) => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>
      </label>
      {hasSelection && (
        <button type="button" className={styles.clearBtn} onClick={clearAll} title="Clear all filters and reset map view to Uganda">
          Clear <span aria-hidden>×</span>
        </button>
      )}
      <span className={`${styles.breadcrumb} ${!breadcrumb ? styles.breadcrumbEmpty : ''}`} title={breadcrumb || 'All Uganda'}>
        {breadcrumb || 'All Uganda · 4 regions · 146 districts'}
      </span>
    </div>
  )
}
