import { useState, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from 'react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { listSurveys, getSurveysPending, getDistricts, getSurvey } from '../api/client'
import { SurveyForm } from '../components/SurveyForm'
import { PCIBadge } from '../components/PCIBadge'
import { RoadClassBadge } from '../components/RoadClassBadge'
import { Tooltip } from '../components/Tooltip'
import { useMapStore } from '../stores/mapStore'
import { formatDate } from '../utils/format'
import styles from './SurveysPage.module.css'

const LIMIT = 50
const ROAD_CLASSES = ['A', 'B', 'C', 'D', 'Urban', 'Village']

function isDemoOrPlaceholder(name: string | null | undefined): boolean {
  if (!name || !name.trim()) return true
  const lower = name.toLowerCase()
  return lower === 'demo surveyor' || lower === '—' || lower === 'unknown'
}

export function SurveysPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const [tab, setTab] = useState<'list' | 'pending' | 'new'>('list')
  const [districtId, setDistrictId] = useState('')
  const [roadClassFilter, setRoadClassFilter] = useState('')
  const [surveyorFilter, setSurveyorFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [listPage, setListPage] = useState(0)
  const [pendingDistrictId, setPendingDistrictId] = useState('')
  const [pendingClassFilter, setPendingClassFilter] = useState('')
  const [daysSinceSurvey, setDaysSinceSurvey] = useState(365)
  const [pendingPage, setPendingPage] = useState(0)
  const [showNewForm, setShowNewForm] = useState(false)
  const [prefillSegmentId, setPrefillSegmentId] = useState<string | null>(null)
  const [detailSurveyId, setDetailSurveyId] = useState<string | null>(null)
  const [surveyStep, setSurveyStep] = useState(1)

  useEffect(() => {
    const state = location.state as { segmentId?: string } | null
    if (state?.segmentId) {
      setPrefillSegmentId(state.segmentId)
      setShowNewForm(true)
      setTab('new')
    }
  }, [location.state])

  const { data: districtsData } = useQuery('districts', () => getDistricts())
  const districts = districtsData?.items ?? []

  const { data: listData, isLoading: listLoading } = useQuery(
    ['surveys', districtId, fromDate, toDate, listPage],
    () =>
      listSurveys({
        district_id: districtId || undefined,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        limit: LIMIT,
        offset: listPage * LIMIT,
      }),
    { enabled: tab === 'list' }
  )
  const rawItems = listData?.items ?? []
  const surveyTotalRaw = listData?.total ?? 0

  const surveyItems = useMemo(() => {
    let items = rawItems
    if (roadClassFilter) {
      items = items.filter((r) => (r.road_class ?? '') === roadClassFilter)
    }
    if (surveyorFilter) {
      items = items.filter((r) => (r.surveyor_name ?? '') === surveyorFilter)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      items = items.filter(
        (r) =>
          (r.segment_code ?? '').toLowerCase().includes(q) ||
          (r.road_name ?? '').toLowerCase().includes(q) ||
          (r.segment_id ?? '').toLowerCase().includes(q)
      )
    }
    return items
  }, [rawItems, roadClassFilter, surveyorFilter, searchQuery])
  const surveyTotal = searchQuery.trim() || roadClassFilter || surveyorFilter ? surveyItems.length : surveyTotalRaw

  const listPages = Math.ceil(surveyTotalRaw / LIMIT)
  const surveyors = useMemo(() => {
    const set = new Set<string>()
    rawItems.forEach((r) => {
      const n = r.surveyor_name?.trim()
      if (n) set.add(n)
    })
    return Array.from(set).sort()
  }, [rawItems])

  const { data: pendingData, isLoading: pendingLoading } = useQuery(
    ['surveys-pending', pendingDistrictId, pendingClassFilter, daysSinceSurvey, pendingPage],
    () =>
      getSurveysPending({
        district_id: pendingDistrictId || undefined,
        road_class: pendingClassFilter || undefined,
        days_since_survey: daysSinceSurvey,
        limit: LIMIT,
        offset: pendingPage * LIMIT,
      }),
    { enabled: tab === 'pending' }
  )
  const pendingItems = pendingData?.items ?? []
  const pendingTotal = pendingData?.total ?? 0
  const pendingPages = Math.ceil(pendingTotal / LIMIT)

  const { data: detailSurvey, isLoading: detailLoading } = useQuery(
    ['survey', detailSurveyId],
    () => getSurvey(detailSurveyId!),
    { enabled: !!detailSurveyId }
  )

  const handleSurveySuccess = () => {
    queryClient.invalidateQueries('surveys')
    queryClient.invalidateQueries('surveys-pending')
    setShowNewForm(false)
    setPrefillSegmentId(null)
    setSurveyStep(1)
  }

  const openNewSurveyWithSegment = (segmentId: string) => {
    setPrefillSegmentId(segmentId)
    setShowNewForm(true)
    setTab('new')
  }

  const openDetail = (surveyId: string) => setDetailSurveyId(surveyId)
  const closeDetail = () => setDetailSurveyId(null)

  const viewOnMap = (segmentId: string) => {
    useMapStore.getState().setSelectedRoadSegmentId(segmentId)
    navigate('/map')
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Condition Surveys</h1>
        <p className={styles.subtitle}>Manage road condition surveys and assign surveyors.</p>
      </header>

      <div className={styles.tabs}>
        {(['list', 'pending', 'new'] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={tab === t ? styles.tabActive : styles.tab}
            onClick={() => {
              setTab(t)
              if (t !== 'new') setShowNewForm(false)
              if (t !== 'list') closeDetail()
            }}
            title={t === 'list' ? 'View all recorded surveys' : t === 'pending' ? 'Segments with no or old survey' : 'Record a new condition survey'}
          >
            {t === 'list' && 'Survey list'}
            {t === 'pending' && 'Pending (unsurveyed)'}
            {t === 'new' && 'New survey'}
          </button>
        ))}
      </div>

      {tab === 'list' && (
        <>
          <div className={styles.toolbar}>
            <select value={districtId} onChange={(e) => setDistrictId(e.target.value)} className={styles.select} title="District">
              <option value="">Select district ({districts.length || 146} districts)</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select value={roadClassFilter} onChange={(e) => setRoadClassFilter(e.target.value)} className={styles.select} title="Road class">
              <option value="">Road class</option>
              {ROAD_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={surveyorFilter} onChange={(e) => setSurveyorFilter(e.target.value)} className={styles.select} title="Surveyor">
              <option value="">Surveyor</option>
              {surveyors.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={styles.input} title="From date" />
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className={styles.input} title="To date" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search road name or segment ID…"
              className={styles.searchInput}
              title="Search by road name or segment ID"
            />
            <span className={styles.countBadge}>{surveyTotal} surveys recorded{districtId ? ` · ${districts.find((d) => d.id === districtId)?.name ?? 'District'}` : ' · All districts'}</span>
          </div>
          {(() => {
            const surveyedDistricts = new Set(rawItems.map((r) => r.district_id ?? r.district_name).filter(Boolean))
            const totalDistricts = districts.length || 146
            const pct = totalDistricts ? (surveyedDistricts.size / totalDistricts) * 100 : 0
            return (
              <div className={styles.coverageCard}>
                <span className={styles.coverageTitle}>National Survey Coverage</span>
                <div className={styles.coverageBarWrap}>
                  <div className={styles.coverageBar} style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
                <span className={styles.coverageLabel}>
                  {surveyedDistricts.size} of {totalDistricts} districts surveyed · {pct.toFixed(0)}% coverage
                </span>
              </div>
            )
          })()}
          {listLoading && <p className={styles.loading}>Loading…</p>}
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Segment</th>
                  <th>Road name</th>
                  <th>Class</th>
                  <th>District</th>
                  <th>PCI</th>
                  <th>Surveyor</th>
                  <th className={styles.colActions}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {surveyItems.length === 0 && !listLoading && (
                  <tr>
                    <td colSpan={8} className={styles.emptyCell}>
                      <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>📋</div>
                        <p className={styles.emptyTitle}>No surveys yet</p>
                        <p className={styles.emptySubtitle}>Surveys will appear here once recorded.</p>
                        <button type="button" className={styles.btnPrimary} onClick={() => { setTab('new'); setShowNewForm(true) }}>+ New survey</button>
                      </div>
                    </td>
                  </tr>
                )}
                {surveyItems.map((row) => (
                  <tr key={row.id} className={styles.rowClickable} onClick={() => openDetail(row.id)}>
                    <td>{formatDate(row.survey_date)}</td>
                    <td><span className={styles.segmentCode}>{row.segment_code ?? row.segment_id}</span></td>
                    <td>{row.road_name ?? '—'}</td>
                    <td>{row.road_class ? <RoadClassBadge roadClass={row.road_class} /> : '—'}</td>
                    <td>{row.district_name ?? '—'}</td>
                    <td><PCIBadge pci={row.pci_score} /></td>
                    <td>
                      {isDemoOrPlaceholder(row.surveyor_name) ? (
                        <Tooltip content="No surveyor assigned. Click to assign a surveyor to this record.">
                          <span className={styles.unassignedBadge}>⚠ Unassigned</span>
                        </Tooltip>
                      ) : (
                        row.surveyor_name
                      )}
                    </td>
                    <td className={styles.colActions} onClick={(e) => e.stopPropagation()}>
                      <div className={styles.rowActions}>
                        <button type="button" className={styles.actionBtn} onClick={() => viewOnMap(row.segment_id)}>View on Map</button>
                        <button type="button" className={styles.actionBtnGhost} onClick={() => openDetail(row.id)}>Edit</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {listPages > 1 && (
            <div className={styles.pagination}>
              <button type="button" disabled={listPage === 0} onClick={() => setListPage((p) => p - 1)}>Previous</button>
              <span>Page {listPage + 1} of {listPages}</span>
              <button type="button" disabled={listPage >= listPages - 1} onClick={() => setListPage((p) => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}

      {tab === 'pending' && (
        <>
          <div className={styles.toolbar}>
            <select value={pendingDistrictId} onChange={(e) => setPendingDistrictId(e.target.value)} className={styles.select}>
              <option value="">District</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select value={pendingClassFilter} onChange={(e) => setPendingClassFilter(e.target.value)} className={styles.select}>
              <option value="">Road class</option>
              {ROAD_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <label className={styles.labelInline}>
              Not surveyed in (days)
              <input type="number" value={daysSinceSurvey} onChange={(e) => setDaysSinceSurvey(parseInt(e.target.value, 10) || 365)} className={styles.inputNarrow} />
            </label>
            <button type="button" className={styles.btnPrimary} onClick={() => { setTab('new'); setShowNewForm(true) }}>+ New survey</button>
          </div>
          {pendingLoading && <p className={styles.loading}>Loading…</p>}
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Segment</th>
                  <th>Road name</th>
                  <th>Class</th>
                  <th>District</th>
                  <th>Length (km)</th>
                  <th>Last survey</th>
                  <th className={styles.colActions}></th>
                </tr>
              </thead>
              <tbody>
                {pendingItems.length === 0 && !pendingLoading && (
                  <tr>
                    <td colSpan={7} className={styles.emptyCell}>
                      <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>✅</div>
                        <p className={styles.emptyTitle}>No pending segments</p>
                        <p className={styles.emptySubtitle}>All segments in this filter have recent surveys.</p>
                      </div>
                    </td>
                  </tr>
                )}
                {pendingItems.map((row) => (
                  <tr key={row.id}>
                    <td><span className={styles.segmentCode}>{row.segment_code}</span></td>
                    <td>{row.road_name ?? '—'}</td>
                    <td>{row.road_class ? <RoadClassBadge roadClass={row.road_class} /> : '—'}</td>
                    <td>{row.district_name ?? '—'}</td>
                    <td>{row.length_m != null ? (row.length_m / 1000).toFixed(2) : '—'}</td>
                    <td>{row.last_survey_date ? formatDate(row.last_survey_date) : 'Never'}</td>
                    <td className={styles.colActions}>
                      <div className={styles.rowActions}>
                        <button type="button" className={styles.btnPrimary} onClick={() => openNewSurveyWithSegment(row.id)}>Assign surveyor</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pendingPages > 1 && (
            <div className={styles.pagination}>
              <button type="button" disabled={pendingPage === 0} onClick={() => setPendingPage((p) => p - 1)}>Previous</button>
              <span>Page {pendingPage + 1} of {pendingPages}</span>
              <button type="button" disabled={pendingPage >= pendingPages - 1} onClick={() => setPendingPage((p) => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}

      {tab === 'new' && (
        <>
          <div className={styles.stepIndicator}>
            <span className={styles.stepLabel}>Step {surveyStep} of 4</span>
            {[1, 2, 3, 4].map((s) => (
              <button key={s} type="button" className={surveyStep === s ? styles.stepActive : styles.step} onClick={() => setSurveyStep(s)}>
                {s}
              </button>
            ))}
          </div>
          {!showNewForm && (
            <button type="button" className={styles.btnPrimary} onClick={() => setShowNewForm(true)}>+ New condition survey</button>
          )}
          {showNewForm && (
            <SurveyForm
              initialSegmentId={prefillSegmentId}
              onSuccess={handleSurveySuccess}
              onCancel={() => setShowNewForm(false)}
            />
          )}
        </>
      )}

      <div className={`${styles.panelOverlay} ${detailSurveyId ? styles.panelOverlayVisible : ''}`} onClick={closeDetail} aria-hidden="true" />
      <aside className={`${styles.detailPanel} ${detailSurveyId ? styles.detailPanelOpen : ''}`}>
        {detailSurveyId && (
          <>
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Survey detail</h2>
              <button type="button" className={styles.panelClose} onClick={closeDetail} aria-label="Close">×</button>
            </div>
            {detailLoading && <p className={styles.loading}>Loading…</p>}
            {detailSurvey && !detailLoading && (
              <div className={styles.panelBody}>
                <h3 className={styles.panelRoadName}>{detailSurvey.road_name ?? 'Unnamed road'}</h3>
                <p className={styles.panelSegmentId}>{detailSurvey.segment_code ?? detailSurvey.segment_id}</p>
                <div className={styles.pciBlock}>
                  <PCIBadge pci={detailSurvey.pci_score} />
                </div>
                <p className={styles.panelMeta}>Survey date: {formatDate(detailSurvey.survey_date)}</p>
                <p className={styles.panelMeta}>Surveyor: {detailSurvey.surveyor_name ?? 'Unknown'}</p>
                <div className={styles.defectBlock}>
                  <h4 className={styles.defectTitle}>Defects</h4>
                  <ul className={styles.defectList}>
                    <li>Cracking: {detailSurvey.cracking_percent != null ? `${detailSurvey.cracking_percent}%` : '—'}</li>
                    <li>Rutting: {detailSurvey.rutting_depth_mm != null ? `${detailSurvey.rutting_depth_mm} mm` : '—'}</li>
                    <li>Potholes: {detailSurvey.pothole_count != null ? detailSurvey.pothole_count : '—'} {detailSurvey.pothole_severity ? `(${detailSurvey.pothole_severity})` : ''}</li>
                  </ul>
                </div>
                {detailSurvey.survey_notes && <p className={styles.panelNotes}>{detailSurvey.survey_notes}</p>}
                <div className={styles.panelActions}>
                  <button type="button" className={styles.btnPrimary} onClick={() => viewOnMap(detailSurvey.segment_id)}>View on Map</button>
                  <button type="button" className={styles.btnGhost} onClick={() => { closeDetail(); setTab('new'); setPrefillSegmentId(detailSurvey.segment_id); setShowNewForm(true); }}>Edit survey</button>
                </div>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  )
}
