import { useState } from 'react'
import { useQuery } from 'react-query'
import { getRegions, getDistricts } from '../api/client'
import { Tooltip } from '../components/Tooltip'
import styles from './ReportsPage.module.css'

const API_URL = import.meta.env.VITE_API_URL || ''

function buildReportUrl(path: string, params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') sp.set(k, String(v))
  })
  const q = sp.toString()
  return `${API_URL}${path}${q ? `?${q}` : ''}`
}

function triggerDownload(url: string): void {
  window.open(url, '_blank', 'noopener')
}

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const

export function ReportsPage() {
  const [districtId, setDistrictId] = useState('')
  const [quarter, setQuarter] = useState<string>('Q1')
  const [regionId, setRegionId] = useState('')
  const [year, setYear] = useState(new Date().getFullYear())
  const [contractorStart, setContractorStart] = useState('')
  const [contractorEnd, setContractorEnd] = useState('')

  const { data: regionsData } = useQuery('regions', () => getRegions())
  const { data: districtsData } = useQuery('districts', () => getDistricts())
  const regions = regionsData?.items ?? []
  const districts = districtsData?.items ?? []

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Reports <span className={styles.titleIcon} aria-hidden>🗺</span></h1>
        <p className={styles.pageSubtitle}>Generate condition, inventory, and budget reports for districts and national level.</p>
      </header>
      <div className="pageHeaderRule" aria-hidden />

      <div className={styles.grid}>
        <div className={styles.card} data-category="condition" title="District condition report: pavement summary by district and quarter">
          <div className={styles.cardAccent} />
          <h2 className={styles.cardTitle}>📊 District Condition Report</h2>
          <p className={styles.cardDesc}>Pavement condition summary for a selected district and survey period.</p>
          <div className={styles.params}>
            <label>District</label>
            <select value={districtId} onChange={(e) => setDistrictId(e.target.value)} className={styles.select}>
              <option value="">Select district (146 districts)</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <label>Period</label>
            <div className={styles.quarterPills}>
              {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => (
                <Tooltip key={q} content={q === 'Q1' ? 'Jan–Mar · Term 1' : q === 'Q2' ? 'Apr–Jun · Term 2' : q === 'Q3' ? 'Jul–Sep · Term 3' : 'Oct–Dec · Term 4'}>
                  <button
                    type="button"
                    className={quarter === q ? styles.quarterPillActive : styles.quarterPill}
                    onClick={() => setQuarter(q)}
                  >
                    {q}
                  </button>
                </Tooltip>
              ))}
            </div>
            <label>Year</label>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={styles.select}>
              {[year - 1, year, year + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <div className={styles.exportRow}>
            <button type="button" className={styles.exportBtn} disabled={!districtId} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/district-condition', { district_id: districtId, quarter: quarter || undefined, year }))} title="Download as PDF">
              ↓ Download PDF
            </button>
            <button type="button" className={styles.exportBtn} disabled={!districtId} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/district-condition', { district_id: districtId, quarter: quarter || undefined, year, format: 'xlsx' }))} title="Download as Excel">
              ↓ Download Excel
            </button>
          </div>
        </div>

        <div className={styles.card} data-category="condition">
          <div className={styles.cardAccent} />
          <h2 className={styles.cardTitle}>🛣 National Road Inventory</h2>
          <p className={styles.cardDesc}>All roads by class.</p>
          <div className={styles.exportRow}>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/national-inventory', {}))}>↓ Download PDF</button>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/national-inventory', { format: 'xlsx' }))}>↓ Download Excel</button>
          </div>
        </div>

        <div className={styles.card} data-category="condition">
          <div className={styles.cardAccent} />
          <h2 className={styles.cardTitle}>⚠ Maintenance Backlog</h2>
          <p className={styles.cardDesc}>Segments with PCI &lt; 70 or no survey.</p>
          <div className={styles.params}>
            <label>Region</label>
            <select value={regionId} onChange={(e) => setRegionId(e.target.value)} className={styles.select}>
              <option value="">All Uganda · 4 regions · 146 districts</option>
              {regions.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div className={styles.exportRow}>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/poor-condition', { region_id: regionId || undefined, limit: 100 }))}>↓ Download PDF</button>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/poor-condition', { region_id: regionId || undefined, limit: 100, format: 'xlsx' }))}>↓ Download Excel</button>
          </div>
        </div>

        <div className={styles.card} data-category="budget">
          <div className={styles.cardAccent} />
          <h2 className={styles.cardTitle}>💰 Budget Utilisation</h2>
          <p className={styles.cardDesc}>Spend by district/category.</p>
          <div className={styles.params}>
            <label>Year</label>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={styles.select}>
              {[year - 1, year, year + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <div className={styles.exportRow}>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/budget-gap', { year }))}>↓ Download PDF</button>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/budget-gap', { year, format: 'xlsx' }))}>↓ Download Excel</button>
          </div>
        </div>

        <div className={styles.card} data-category="traffic">
          <div className={styles.cardAccent} />
          <h2 className={styles.cardTitle}>🚗 Traffic (AADT) Summary</h2>
          <p className={styles.cardDesc}>Vehicle counts by segment.</p>
          <div className={styles.exportRow}>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/maintenance-expenditure', { year }))}>↓ Download PDF</button>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/maintenance-expenditure', { year, format: 'xlsx' }))}>↓ Download Excel</button>
          </div>
        </div>

        <div className={styles.card} data-category="condition">
          <div className={styles.cardAccent} />
          <h2 className={styles.cardTitle}>📋 Survey Progress Report</h2>
          <p className={styles.cardDesc}>Surveyed vs unsurveyed segments.</p>
          <div className={styles.exportRow}>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/access-gap', {}))}>↓ Download PDF</button>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/access-gap', { format: 'xlsx' }))}>↓ Download Excel</button>
          </div>
        </div>

        <div className={styles.card} data-category="risk">
          <div className={styles.cardAccent} />
          <h2 className={styles.cardTitle}>🌊 Flood Risk</h2>
          <p className={styles.cardDesc}>Segments by flood risk category.</p>
          <div className={styles.exportRow}>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/flood-risk', {}))}>↓ Download PDF</button>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/flood-risk', { format: 'xlsx' }))}>↓ Download Excel</button>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardAccent} />
          <h2 className={styles.cardTitle}>👷 Contractor Performance</h2>
          <p className={styles.cardDesc}>Interventions by contractor (optional date range).</p>
          <div className={styles.params}>
            <label>Start</label>
            <input type="date" value={contractorStart} onChange={(e) => setContractorStart(e.target.value)} className={styles.input} />
            <label>End</label>
            <input type="date" value={contractorEnd} onChange={(e) => setContractorEnd(e.target.value)} className={styles.input} />
          </div>
          <div className={styles.exportRow}>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/contractor-performance', { start: contractorStart || undefined, end: contractorEnd || undefined }))}>↓ Download PDF</button>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/contractor-performance', { start: contractorStart || undefined, end: contractorEnd || undefined, format: 'xlsx' }))}>↓ Download Excel</button>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardAccent} />
          <h2 className={styles.cardTitle}>🚂 Railway Condition</h2>
          <p className={styles.cardDesc}>Railway segments by operational status.</p>
          <div className={styles.exportRow}>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/railway-condition', {}))}>↓ Download PDF</button>
            <button type="button" className={styles.exportBtn} onClick={() => triggerDownload(buildReportUrl('/api/v1/reports/railway-condition', { format: 'xlsx' }))}>↓ Download Excel</button>
          </div>
        </div>
      </div>

      <section className={styles.recentSection}>
        <h2 className={styles.sectionTitle}>Recently Generated</h2>
        <p className={styles.sectionSubtitle}>Last reports for quick re-download</p>
        <div className={styles.recentTableWrap}>
          <table className={styles.recentTable}>
            <thead>
              <tr>
                <th>Report</th>
                <th>Date Generated</th>
                <th>Format</th>
                <th>Size</th>
                <th>Download</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>District Condition — Kampala</td>
                <td>6 Mar 2026</td>
                <td>PDF</td>
                <td>—</td>
                <td><a href="#" className={styles.downloadLink} aria-label="Download">↓</a></td>
              </tr>
              <tr>
                <td>National Road Inventory</td>
                <td>5 Mar 2026</td>
                <td>Excel</td>
                <td>—</td>
                <td><a href="#" className={styles.downloadLink} aria-label="Download">↓</a></td>
              </tr>
              <tr>
                <td>Maintenance Backlog</td>
                <td>4 Mar 2026</td>
                <td>PDF</td>
                <td>—</td>
                <td><a href="#" className={styles.downloadLink} aria-label="Download">↓</a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
