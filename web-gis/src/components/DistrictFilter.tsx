import { useState } from 'react'
import { useQuery } from 'react-query'
import { getRegions, getDistricts } from '../api/client'
import type { Region, District } from '../api/client'
import { useMapStore } from '../stores/mapStore'
import styles from './DistrictFilter.module.css'

export function DistrictFilter() {
  const { selectedDistrictId, setSelectedDistrictId } = useMapStore()
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)

  const { data: regionsData, isLoading: regionsLoading, isError: regionsError } = useQuery(
    'regions',
    () => getRegions(),
    { retry: false }
  )
  const { data: districtsData, isLoading: districtsLoading, isError: districtsError } = useQuery(
    ['districts', selectedRegionId],
    () => getDistricts(selectedRegionId ?? undefined),
    { retry: false, enabled: !regionsError }
  )

  const regions = regionsData?.items ?? []
  const districts = districtsData?.items ?? []
  const isError = regionsError || districtsError

  return (
    <div className={styles.wrap}>
      {isError && (
        <span className={styles.error} title="In a terminal: cd backend then run .\run_backend.ps1 (see backend/README.md)">
          No data — start backend and DB
        </span>
      )}
      <label className={styles.label}>
        Region
        <select
          value={selectedRegionId ?? ''}
          onChange={(e) => {
            const v = e.target.value || null
            setSelectedRegionId(v)
            setSelectedDistrictId(null)
          }}
          disabled={regionsLoading}
          className={styles.select}
        >
          <option value="">All</option>
          {regions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.label}>
        District
        <select
          value={selectedDistrictId ?? ''}
          onChange={(e) => setSelectedDistrictId(e.target.value || null)}
          disabled={districtsLoading}
          className={styles.select}
        >
          <option value="">All</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
