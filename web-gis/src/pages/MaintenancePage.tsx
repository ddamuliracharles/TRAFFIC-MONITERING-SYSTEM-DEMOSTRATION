import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useQuery, useQueryClient } from 'react-query'
import { getMaintenanceBacklog, postMaintenanceEstimate, getDistricts, listWorkOrders, createWorkOrder, updateWorkOrder, listInterventions, listTrafficCounts, createTrafficCount } from '../api/client'
import { formatUGX, formatDate } from '../utils/format'
import { MaintenanceForm } from '../components/MaintenanceForm'
import { PCIBadge, pciLabel } from '../components/PCIBadge'
import { Tooltip } from '../components/Tooltip'
import { RoadClassBadge } from '../components/RoadClassBadge'
import type { BacklogItem } from '../api/client'
import styles from './MaintenancePage.module.css'

const INTERVENTION_TYPES = [
  'Routine Grading', 'Pothole Patching', 'Regravelling', 'Resealing', 'Rehabilitation', 'Reconstruction',
]

const WORK_ORDER_STATUSES = [
  'Identified', 'Planned', 'Approved', 'Tendered', 'Contract Awarded',
  'Mobilisation', 'In Progress', 'Substantial Completion',
  'Final Inspection', 'Defects Liability Period', 'Closed',
]

const PCI_BAR_BUCKETS = [
  { key: 'very-poor', label: 'Very Poor (0–40)', color: 'var(--very-poor)', min: 0, max: 40 },
  { key: 'poor', label: 'Poor (41–55)', color: 'var(--poor)', min: 41, max: 55 },
  { key: 'fair', label: 'Fair (56–70)', color: 'var(--fair)', min: 56, max: 70 },
  { key: 'good', label: 'Good (71–100)', color: 'var(--good)', min: 71, max: 100 },
]

function countByBand(items: BacklogItem[], min: number, max: number): number {
  return items.filter((r) => {
    const p = r.pci_score
    if (p == null) return false
    return p >= min && p <= max
  }).length
}

export function MaintenancePage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const [tab, setTab] = useState<'backlog' | 'work_orders' | 'estimator' | 'interventions' | 'traffic' | 'surveys'>('backlog')
  const [districtId, setDistrictId] = useState<string>('')
  const [pciFilter, setPciFilter] = useState<string | null>(null)
  const [estimateSegmentId, setEstimateSegmentId] = useState('')
  const [estimateType, setEstimateType] = useState(INTERVENTION_TYPES[0])
  const [estimateLength, setEstimateLength] = useState('')
  const [estimateResult, setEstimateResult] = useState<{ total_ugx: number; length_km: number; total_usd_approx: number } | null>(null)

  const [woDistrictId, setWoDistrictId] = useState('')
  const [woStatusFilter, setWoStatusFilter] = useState('')
  const [woFormOpen, setWoFormOpen] = useState(false)
  const [woSegmentId, setWoSegmentId] = useState('')
  const [woInterventionType, setWoInterventionType] = useState(INTERVENTION_TYPES[0])
  const [woEstimatedCost, setWoEstimatedCost] = useState('')
  const [woContractor, setWoContractor] = useState('')
  const [woStartDate, setWoStartDate] = useState('')
  const [woEndDate, setWoEndDate] = useState('')
  const [woFundingSource, setWoFundingSource] = useState('')
  const [woSupervisingEngineer, setWoSupervisingEngineer] = useState('')
  const [woFormError, setWoFormError] = useState('')
  const [editingStatusId, setEditingStatusId] = useState<string | null>(null)
  const [editingStatusValue, setEditingStatusValue] = useState('')

  const [intSegmentId, setIntSegmentId] = useState('')
  const [intYear, setIntYear] = useState<number | ''>('')
  const [intFormOpen, setIntFormOpen] = useState(false)
  const [trafficSegmentId, setTrafficSegmentId] = useState('')
  const [trafficYear, setTrafficYear] = useState(new Date().getFullYear())
  const [trafficAadt, setTrafficAadt] = useState('')
  const [trafficFormOpen, setTrafficFormOpen] = useState(false)
  const [trafficFormError, setTrafficFormError] = useState('')

  useEffect(() => {
    const state = location.state as { segmentId?: string; openInterventionForm?: boolean } | null
    if (state?.segmentId && state?.openInterventionForm) {
      setTab('interventions')
      setIntSegmentId(state.segmentId)
      setIntFormOpen(true)
    }
  }, [location.state])

  const { data: districtsData } = useQuery('districts', () => getDistricts())
  const districts = districtsData?.items ?? []

  const { data: backlogData, isLoading: backlogLoading } = useQuery(
    ['backlog', districtId],
    () => getMaintenanceBacklog({ district_id: districtId || undefined, limit: 100 }),
    { enabled: tab === 'backlog' }
  )
  const backlogItems = backlogData?.items ?? []
  const totalBacklog = backlogData?.total ?? 0

  const pciDistribution = useMemo(() => {
    return PCI_BAR_BUCKETS.map((b) => ({
      ...b,
      count: countByBand(backlogItems, b.min, b.max),
    }))
  }, [backlogItems])

  const poorCount = useMemo(() => backlogItems.filter((r) => r.pci_score != null && r.pci_score >= 41 && r.pci_score <= 55).length, [backlogItems])
  const veryPoorCount = useMemo(() => backlogItems.filter((r) => r.pci_score != null && r.pci_score >= 0 && r.pci_score <= 40).length, [backlogItems])

  const filteredBacklog = useMemo(() => {
    if (!pciFilter) return backlogItems
    const bucket = PCI_BAR_BUCKETS.find((b) => b.key === pciFilter)
    if (!bucket) return backlogItems
    return backlogItems.filter((r) => {
      const p = r.pci_score
      if (p == null) return false
      return p >= bucket.min && p <= bucket.max
    })
  }, [backlogItems, pciFilter])

  const { data: workOrdersData, isLoading: woLoading } = useQuery(
    ['work-orders', woDistrictId, woStatusFilter],
    () => listWorkOrders({ district_id: woDistrictId || undefined, status: woStatusFilter || undefined, limit: 100 }),
    { enabled: tab === 'work_orders' }
  )
  const workOrderItems = workOrdersData?.items ?? []
  const workOrderTotal = workOrdersData?.total ?? 0

  const { data: interventionsData, isLoading: intLoading } = useQuery(
    ['interventions', intSegmentId, intYear],
    () => listInterventions({ segment_id: intSegmentId || undefined, year: intYear !== '' ? Number(intYear) : undefined, limit: 100 }),
    { enabled: tab === 'interventions' }
  )
  const interventionItems = interventionsData?.items ?? []
  const interventionTotal = interventionsData?.total ?? 0

  const { data: trafficData, isLoading: trafficLoading } = useQuery(
    ['traffic-counts', trafficSegmentId, trafficYear],
    () => listTrafficCounts({ segment_id: trafficSegmentId || undefined, count_year: trafficYear || undefined, limit: 100 }),
    { enabled: tab === 'traffic' }
  )
  const trafficItems = trafficData?.items ?? []
  const trafficTotal = trafficData?.total ?? 0

  const runEstimate = () => {
    if (!estimateSegmentId || !estimateType) return
    postMaintenanceEstimate({
      segment_id: estimateSegmentId,
      intervention_type: estimateType,
      length_km: estimateLength ? parseFloat(estimateLength) : undefined,
    })
      .then((r) => setEstimateResult({ total_ugx: r.total_ugx, length_km: r.length_km, total_usd_approx: r.total_usd_approx }))
      .catch(() => setEstimateResult(null))
  }

  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setWoFormError('')
    if (!woSegmentId.trim()) {
      setWoFormError('Segment ID is required')
      return
    }
    try {
      await createWorkOrder({
        segment_id: woSegmentId.trim(),
        intervention_type: woInterventionType || undefined,
        estimated_cost_ugx: woEstimatedCost ? parseInt(woEstimatedCost, 10) : undefined,
        contractor_name: woContractor || undefined,
        start_date: woStartDate || undefined,
        end_date: woEndDate || undefined,
        funding_source: woFundingSource || undefined,
        supervising_engineer: woSupervisingEngineer || undefined,
        status: 'Planned',
      })
      queryClient.invalidateQueries('work-orders')
      queryClient.invalidateQueries('interventions')
      setWoFormOpen(false)
      setWoSegmentId('')
      setWoEstimatedCost('')
      setWoContractor('')
      setWoStartDate('')
      setWoEndDate('')
      setWoFundingSource('')
      setWoSupervisingEngineer('')
    } catch (err) {
      setWoFormError(err instanceof Error ? err.message : 'Failed to create work order')
    }
  }

  const handleCreateTrafficCount = async (e: React.FormEvent) => {
    e.preventDefault()
    setTrafficFormError('')
    if (!trafficSegmentId.trim()) {
      setTrafficFormError('Segment ID is required')
      return
    }
    try {
      await createTrafficCount({
        segment_id: trafficSegmentId.trim(),
        count_year: trafficYear,
        aadt: trafficAadt ? parseInt(trafficAadt, 10) : undefined,
      })
      queryClient.invalidateQueries('traffic-counts')
      setTrafficFormOpen(false)
      setTrafficSegmentId('')
      setTrafficAadt('')
    } catch (err) {
      setTrafficFormError(err instanceof Error ? err.message : 'Failed to add traffic count')
    }
  }

  const handleUpdateStatus = async (id: string) => {
    if (!editingStatusValue) return
    try {
      await updateWorkOrder(id, { status: editingStatusValue })
      queryClient.invalidateQueries('work-orders')
      setEditingStatusId(null)
      setEditingStatusValue('')
    } catch {
      setEditingStatusId(null)
    }
  }

  const maxPciCount = Math.max(1, ...pciDistribution.map((d) => d.count))

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Maintenance</h1>
        <p className={styles.pageSubtitle}>Road maintenance backlog & work orders management</p>
      </header>
      <div className="pageHeaderRule" aria-hidden />
      <div className={styles.tabs}>
        {(['backlog', 'work_orders', 'estimator', 'interventions', 'traffic', 'surveys'] as const).map((t) => (
          <button key={t} type="button" className={tab === t ? styles.tabActive : styles.tab} onClick={() => setTab(t)} title={t === 'backlog' ? 'Segments needing work' : t === 'work_orders' ? 'Work orders and status' : t === 'estimator' ? 'Estimate intervention cost' : t === 'interventions' ? 'Logged interventions' : t === 'traffic' ? 'Traffic counts (AADT)' : 'Condition surveys'}>
            {t === 'backlog' && 'Backlog'}
            {t === 'work_orders' && 'Work Orders'}
            {t === 'estimator' && 'Cost Estimator'}
            {t === 'interventions' && 'Interventions'}
            {t === 'traffic' && 'Traffic (AADT)'}
            {t === 'surveys' && 'Condition Surveys'}
          </button>
        ))}
      </div>

      {tab === 'backlog' && (
        <div className={styles.backlogLayout}>
          <div>
            <div className={styles.districtFilterRow}>
              <select value={districtId} onChange={(e) => setDistrictId(e.target.value)} className={styles.filterInline} aria-label="District" title="Filter backlog by district">
                <option value="">All districts</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className={styles.card}>
                <div className={styles.cardTitleRow}>
                <h2 className={styles.cardTitle}>Pavement Condition Index (PCI) Summary</h2>
                <Tooltip content="Pavement Condition Index: 0–100 scale measuring road surface quality. Below 40 = Very Poor, 41–55 = Poor, 56–70 = Fair, 71–100 = Good. Click a bar to filter the segment list.">
                  <span className={styles.cardTitleTooltip} aria-label="What is PCI?">ℹ What is PCI?</span>
                </Tooltip>
              </div>
              <div className={styles.kpiRow}>
                <span className={styles.kpiChip} style={{ background: 'rgba(255,59,48,0.12)', color: 'var(--poor)' }}>
                  🔴 {totalBacklog} segment{totalBacklog !== 1 ? 's' : ''} needing work
                </span>
                {poorCount > 0 && (
                  <span className={styles.kpiChipPoor}>⚠ {poorCount} Poor</span>
                )}
                {veryPoorCount > 0 && (
                  <span className={styles.kpiChipVeryPoor}>🚨 {veryPoorCount} Very Poor</span>
                )}
              </div>
              <div className={styles.pciBars}>
                {pciDistribution.map((d) => {
                  const km = backlogItems.filter((r) => r.pci_score != null && r.pci_score >= d.min && r.pci_score <= d.max).reduce((s, r) => s + (r.length_m ?? 0) / 1000, 0)
                  return (
                    <button
                      key={d.key}
                      type="button"
                      className={styles.pciBarRow}
                      data-active={pciFilter === d.key ? 'true' : 'false'}
                      onClick={() => setPciFilter(pciFilter === d.key ? null : d.key)}
                    >
                      <span className={styles.pciBarLabel}>{d.label}</span>
                      <div className={styles.pciBarTrack}>
                        <div
                          className={styles.pciBarFill}
                          style={{ width: `${maxPciCount ? (d.count / maxPciCount) * 100 : 0}%`, background: d.color }}
                        />
                      </div>
                      <span className={styles.pciBarValue}>{d.count} segment{d.count !== 1 ? 's' : ''} · {km.toFixed(1)} km</span>
                    </button>
                  )
                })}
              </div>
              <div className={styles.pciLegend}>
                <span className={styles.pciLegendItem} style={{ color: 'var(--very-poor)' }}>■ Very Poor</span>
                <span className={styles.pciLegendItem} style={{ color: 'var(--poor)' }}>■ Poor</span>
                <span className={styles.pciLegendItem} style={{ color: 'var(--fair)' }}>■ Fair</span>
                <span className={styles.pciLegendItem} style={{ color: 'var(--good)' }}>■ Good</span>
              </div>
            </div>
          </div>
          <div className={styles.card}>
            <div className={styles.cardTitleRow}>
              <h2 className={styles.cardTitle}>Segments Requiring Intervention ({filteredBacklog.length})</h2>
              <button type="button" className={styles.btn} onClick={() => setWoFormOpen(true)} title="Create a new work order">+ Create Work Order</button>
            </div>
            {backlogLoading && <p className={styles.sectionSubtitle}>Loading…</p>}
            {!backlogLoading && filteredBacklog.length === 0 && (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>📋</div>
                <p className={styles.emptyTitle}>No segments in this view</p>
                <p className={styles.emptyDesc}>
                  {pciFilter ? 'Clear the PCI filter or select another district.' : 'No backlog for the selected district.'}
                </p>
                {pciFilter && (
                  <button type="button" className={styles.btn} onClick={() => setPciFilter(null)}>Clear filter</button>
                )}
              </div>
            )}
            {!backlogLoading && filteredBacklog.length > 0 && (
              <div className={styles.backlogList}>
                {filteredBacklog.map((row) => (
                  <div key={row.id} className={styles.segmentCard}>
                    <div className={styles.segmentCardHeader}>
                      <PCIBadge pci={row.pci_score} />
                      <span className={styles.segmentCode}>{row.segment_code}</span>
                    </div>
                    <p className={styles.segmentCondition}>{row.pci_score != null ? pciLabel(row.pci_score).toUpperCase() : '—'}</p>
                    <p className={styles.segmentMeta}>
                      {row.road_name || 'Unnamed road'}
                    </p>
                    <p className={styles.segmentMeta2}>
                      Class {row.road_class || '—'} · {row.length_m != null ? `${(row.length_m / 1000).toFixed(1)} km` : '—'} · {row.district_name || '—'}
                    </p>
                    <p className={styles.segmentMeta3}>
                      Last surveyed: {formatDate(row.survey_date)}
                      {row.survey_date && (Date.now() - new Date(row.survey_date).getTime()) > 365 * 24 * 60 * 60 * 1000 && (
                        <span className={styles.surveyStale}> · <span className={styles.surveyStaleIcon}>⚠ Surveyed over 1 year ago</span></span>
                      )}
                    </p>
                    <div className={styles.segmentActions}>
                      <button type="button" className={styles.btn} onClick={() => { setWoSegmentId(row.id); setWoFormOpen(true) }}>🛣 Create Work Order ▶</button>
                      <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={() => navigate('/map', { state: { segmentId: row.id } })}>View on Map 🗺</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'work_orders' && (
        <>
          <div className={styles.toolbar}>
            <label>District
              <select value={woDistrictId} onChange={(e) => setWoDistrictId(e.target.value)} className={styles.select}>
                <option value="">All</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </label>
            <label>Status
              <select value={woStatusFilter} onChange={(e) => setWoStatusFilter(e.target.value)} className={styles.select}>
                <option value="">All</option>
                {WORK_ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <button type="button" className={styles.btn} onClick={() => setWoFormOpen(true)}>+ New Work Order</button>
          </div>
          {woFormOpen && (
            <div className={styles.modalOverlay} onClick={() => setWoFormOpen(false)}>
              <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <h3>New work order</h3>
                <form onSubmit={handleCreateWorkOrder}>
                  <label>Segment ID * <input type="text" value={woSegmentId} onChange={(e) => setWoSegmentId(e.target.value)} className={styles.input} required /></label>
                  <label>Intervention type
                    <select value={woInterventionType} onChange={(e) => setWoInterventionType(e.target.value)} className={styles.select}>
                      {INTERVENTION_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <label>Estimated cost (UGX) <input type="number" value={woEstimatedCost} onChange={(e) => setWoEstimatedCost(e.target.value)} className={styles.input} /></label>
                  <label>Contractor <input type="text" value={woContractor} onChange={(e) => setWoContractor(e.target.value)} className={styles.input} /></label>
                  <label>Start date <input type="date" value={woStartDate} onChange={(e) => setWoStartDate(e.target.value)} className={styles.input} /></label>
                  <label>End date <input type="date" value={woEndDate} onChange={(e) => setWoEndDate(e.target.value)} className={styles.input} /></label>
                  <label>Funding source <input type="text" value={woFundingSource} onChange={(e) => setWoFundingSource(e.target.value)} className={styles.input} /></label>
                  <label>Supervising engineer <input type="text" value={woSupervisingEngineer} onChange={(e) => setWoSupervisingEngineer(e.target.value)} className={styles.input} /></label>
                  {woFormError && <p className={styles.error}>{woFormError}</p>}
                  <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                    <button type="submit" className={styles.btn}>Create</button>
                    <button type="button" className={styles.btnSecondary} onClick={() => setWoFormOpen(false)}>Cancel</button>
                  </div>
                </form>
              </div>
            </div>
          )}
          <p className={styles.sectionSubtitle}>Work orders: {workOrderTotal}</p>
          {woLoading && <p className={styles.sectionSubtitle}>Loading…</p>}
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Road</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>District</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {workOrderItems.map((row) => (
                  <tr key={row.id}>
                    <td><code className={styles.mono}>{row.id.slice(0, 8)}…</code></td>
                    <td>{row.road_name ?? row.segment_code ?? row.segment_id}</td>
                    <td>{row.intervention_type ?? '—'}</td>
                    <td>
                      <span className={styles.statusBadge} data-status={row.status}>{row.status}</span>
                    </td>
                    <td>{row.district_name ?? '—'}</td>
                    <td>{formatDate(row.start_date)}</td>
                    <td className={styles.rowActions}>
                      {editingStatusId === row.id ? (
                        <>
                          <select value={editingStatusValue} onChange={(e) => setEditingStatusValue(e.target.value)} className={styles.select} style={{ width: 140 }}>
                            {WORK_ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          <button type="button" className={styles.btn} onClick={() => handleUpdateStatus(row.id)}>Save</button>
                          <button type="button" className={styles.btnSecondary} onClick={() => setEditingStatusId(null)}>Cancel</button>
                        </>
                      ) : (
                        <button type="button" className={styles.btnSecondary} onClick={() => { setEditingStatusId(row.id); setEditingStatusValue(row.status) }}>Edit status</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'estimator' && (
        <div className={`${styles.card} ${styles.estimatorCard}`}>
          <h2 className={styles.cardTitle}>Cost Estimator</h2>
          <p className={styles.sectionSubtitle}>Estimate maintenance cost for a road segment.</p>
          <form className={styles.estimator} onSubmit={(e) => { e.preventDefault(); runEstimate() }}>
            <label>Road segment ID <input type="text" value={estimateSegmentId} onChange={(e) => setEstimateSegmentId(e.target.value)} placeholder="Segment UUID" className={styles.input} /></label>
            <label>Intervention type
              <select value={estimateType} onChange={(e) => setEstimateType(e.target.value)} className={styles.select}>
                {INTERVENTION_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>Length (km, optional) <input type="number" value={estimateLength} onChange={(e) => setEstimateLength(e.target.value)} placeholder="Auto from segment" className={styles.input} /></label>
            <button type="submit" className={styles.btn} title="Calculate estimated cost for the selected segment and intervention">Generate Estimate</button>
          </form>
          {estimateResult && (
            <div className={styles.estimateResult}>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Length: {estimateResult.length_km.toFixed(2)} km</p>
              <p className={styles.total}>Total: {formatUGX(estimateResult.total_ugx)}</p>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>≈ USD {estimateResult.total_usd_approx.toLocaleString()}</p>
            </div>
          )}
        </div>
      )}

      {tab === 'interventions' && (
        <>
          <div className={styles.toolbar}>
            <label>Segment ID <input type="text" value={intSegmentId} onChange={(e) => setIntSegmentId(e.target.value)} placeholder="Filter by UUID" className={styles.input} style={{ width: 280 }} /></label>
            <label>Year <input type="number" value={intYear} onChange={(e) => setIntYear(e.target.value === '' ? '' : parseInt(e.target.value, 10))} placeholder="All" className={styles.input} style={{ width: 80 }} /></label>
            <button type="button" className={styles.btn} onClick={() => setIntFormOpen(true)}>Log intervention</button>
          </div>
          {intFormOpen && (
            <MaintenanceForm
              initialSegmentId={intSegmentId || null}
              onSuccess={() => { queryClient.invalidateQueries('interventions'); setIntFormOpen(false) }}
              onCancel={() => setIntFormOpen(false)}
            />
          )}
          <p className={styles.sectionSubtitle}>Interventions: {interventionTotal}</p>
          {intLoading && <p className={styles.sectionSubtitle}>Loading…</p>}
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Segment</th>
                  <th>Road</th>
                  <th>District</th>
                  <th>Type</th>
                  <th>Contractor</th>
                  <th>Contract (UGX)</th>
                  <th>Start</th>
                  <th>Completion</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {interventionItems.map((row) => (
                  <tr key={row.id}>
                    <td><code className={styles.mono}>{row.segment_code ?? row.segment_id}</code></td>
                    <td>{row.road_name ?? '—'}</td>
                    <td>{row.district_name ?? '—'}</td>
                    <td>{row.intervention_type ?? '—'}</td>
                    <td>{row.contractor_name ?? '—'}</td>
                    <td>{row.contract_value_ugx != null ? formatUGX(row.contract_value_ugx) : '—'}</td>
                    <td>{formatDate(row.start_date)}</td>
                    <td>{formatDate(row.completion_date)}</td>
                    <td>{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'traffic' && (
        <>
          <div className={styles.toolbar}>
            <label>Segment ID <input type="text" value={trafficSegmentId} onChange={(e) => setTrafficSegmentId(e.target.value)} placeholder="Filter by UUID" className={styles.input} style={{ width: 280 }} /></label>
            <label>Year <input type="number" value={trafficYear} onChange={(e) => setTrafficYear(Number(e.target.value))} className={styles.input} style={{ width: 80 }} /></label>
            <button type="button" className={styles.btn} onClick={() => setTrafficFormOpen(true)}>Add AADT record</button>
          </div>
          {trafficFormOpen && (
            <div className={styles.modalOverlay} onClick={() => setTrafficFormOpen(false)}>
              <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <h3>New traffic count (AADT)</h3>
                <form onSubmit={handleCreateTrafficCount}>
                  <label>Segment ID * <input type="text" value={trafficSegmentId} onChange={(e) => setTrafficSegmentId(e.target.value)} className={styles.input} required /></label>
                  <label>Year * <input type="number" value={trafficYear} onChange={(e) => setTrafficYear(Number(e.target.value))} className={styles.input} required /></label>
                  <label>AADT (vehicles/day) <input type="number" value={trafficAadt} onChange={(e) => setTrafficAadt(e.target.value)} className={styles.input} /></label>
                  {trafficFormError && <p className={styles.error}>{trafficFormError}</p>}
                  <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                    <button type="submit" className={styles.btn}>Save</button>
                    <button type="button" className={styles.btnSecondary} onClick={() => setTrafficFormOpen(false)}>Cancel</button>
                  </div>
                </form>
              </div>
            </div>
          )}
          <p className={styles.sectionSubtitle}>Traffic count records: {trafficTotal}</p>
          {trafficLoading && <p className={styles.sectionSubtitle}>Loading…</p>}
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Segment</th>
                  <th>Road</th>
                  <th>District</th>
                  <th>Year</th>
                  <th>AADT</th>
                </tr>
              </thead>
              <tbody>
                {trafficItems.map((row) => (
                  <tr key={row.id}>
                    <td><code className={styles.mono}>{row.segment_code ?? row.segment_id}</code></td>
                    <td>{row.road_name ?? '—'}</td>
                    <td>{row.district_name ?? '—'}</td>
                    <td>{row.count_year}</td>
                    <td>{row.aadt != null ? row.aadt.toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'surveys' && (
        <p className={styles.sectionSubtitle}>
          Condition surveys are on the <Link to="/surveys" className={styles.linkSurveys}>Surveys page</Link> — submit and list surveys there.
        </p>
      )}
    </div>
  )
}
