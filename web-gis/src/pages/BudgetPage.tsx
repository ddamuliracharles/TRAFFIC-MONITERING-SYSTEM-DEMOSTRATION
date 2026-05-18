import { useState } from 'react'
import { useQuery } from 'react-query'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import {
  getBudgetOverview,
  getBudgetExpenditure,
  getBudgetGap,
  getBudgetBenchmarking,
} from '../api/client'
import { formatUGX } from '../utils/format'
import styles from './BudgetPage.module.css'

const currentYear = new Date().getFullYear()

export function BudgetPage() {
  const [year, setYear] = useState(currentYear)
  const [expPage, setExpPage] = useState(0)
  const limit = 50

  const { data: overview, isLoading: overviewLoading } = useQuery(
    ['budget-overview', year],
    () => getBudgetOverview(year)
  )
  const { data: expenditure, isLoading: expLoading } = useQuery(
    ['budget-expenditure', year, expPage],
    () => getBudgetExpenditure({ year, limit, offset: expPage * limit })
  )
  const { data: gapData } = useQuery(['budget-gap', year], () => getBudgetGap(year))
  const { data: benchData } = useQuery(['budget-benchmarking', year], () => getBudgetBenchmarking(year))

  const totalBudget = overview?.total_budget_ugx ?? 0
  const totalSpent = overview?.total_spent_ugx ?? 0
  const remaining = overview?.remaining_ugx ?? 0
  const utilisationPct = totalBudget ? Math.min(100, (totalSpent / totalBudget) * 100) : 0
  const expTotal = expenditure?.total ?? 0
  const expPages = Math.ceil(expTotal / limit)

  const hasBudget = totalBudget > 0
  const spentColor = utilisationPct > 90 ? 'var(--poor)' : utilisationPct > 50 ? 'var(--fair)' : 'var(--good)'
  const remainingColor = remaining <= 0 ? 'var(--poor)' : 'var(--good)'

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Budget & Financial Tracking</h1>
        <p className={styles.pageSubtitle}>Annual road maintenance budget allocation and utilisation reporting</p>
      </header>
      <div className="pageHeaderRule" aria-hidden />

      <div className={styles.yearNavWrap}>
        <span className={styles.yearLabel} title="Select financial year">Financial Year</span>
        <div className={styles.yearNav}>
          <button type="button" className={styles.yearBtn} onClick={() => setYear((y) => y - 1)} title={`View ${year - 1}`}>◀ {year - 1}</button>
          <span className={styles.yearCurrent}>FY {year}</span>
          <button type="button" className={styles.yearBtn} onClick={() => setYear((y) => y + 1)} title={`View ${year + 1}`}>{year + 1} ▶</button>
        </div>
      </div>

      {overviewLoading && <p className={styles.sectionSubtitle}>Loading…</p>}

      {!overviewLoading && !hasBudget && (
        <div className={styles.emptyState}>
          <div className={styles.emptyStateBg} aria-hidden />
          <div className={styles.emptyIcon} aria-hidden>🦅</div>
          <p className={styles.emptyTitle}>No Budget Configured</p>
          <p className={styles.emptyTitleSub}>for Financial Year {year}</p>
          <p className={styles.emptyDesc}>
            Allocate funding to begin tracking road maintenance expenditure across Uganda&apos;s districts.
          </p>
          <button type="button" className={styles.btnPrimary} title="Set annual budget to start tracking utilisation">+ Configure Annual Budget</button>
        </div>
      )}

      {!overviewLoading && hasBudget && (
        <>
          <div className={styles.kpiRow}>
            <div className={styles.kpiCard} data-accent>
              <span className={styles.kpiLabel}>Total Budget</span>
              <span className={styles.kpiValue}>{formatUGX(totalBudget)}</span>
            </div>
            <div className={styles.kpiCard} style={{ borderColor: spentColor }}>
              <span className={styles.kpiLabel}>Spent</span>
              <span className={styles.kpiValue} style={{ color: spentColor }}>{formatUGX(totalSpent)}</span>
              <span className={styles.kpiTrend}>{utilisationPct.toFixed(0)}% utilised</span>
            </div>
            <div className={styles.kpiCard} style={{ borderColor: remainingColor }}>
              <span className={styles.kpiLabel}>Remaining</span>
              <span className={styles.kpiValue} style={{ color: remainingColor }}>{formatUGX(remaining)}</span>
            </div>
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Utilisation</h2>
            <div className={styles.utilBar}>
              <div
                className={styles.utilBarFill}
                style={{
                  width: `${utilisationPct}%`,
                  background: utilisationPct > 90 ? 'var(--poor)' : utilisationPct > 70 ? 'var(--fair)' : 'var(--good)',
                }}
              />
            </div>
            <div className={styles.utilMarkers}>
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
            <p className={styles.utilSummary}>
              UGX {totalSpent.toLocaleString()} of UGX {totalBudget.toLocaleString()} utilised ({utilisationPct.toFixed(1)}%)
            </p>
          </div>

          {overview?.by_funding_source && overview.by_funding_source.length > 0 && (
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>Spending by funding source</h2>
              <p className={styles.sectionSubtitle}>Breakdown by category</p>
              <ul className={styles.fundingList}>
                {overview.by_funding_source.map((s) => (
                  <li key={s.funding_source}>
                    <span className={styles.fundingName}>{s.funding_source}</span>
                    <span className={styles.fundingValue}>{formatUGX(s.spent_ugx)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {gapData && gapData.items.length > 0 && (
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>Budget by district</h2>
              <p className={styles.sectionSubtitle}>Allocated vs spent</p>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>District</th>
                      <th>Allocated</th>
                      <th>Spent</th>
                      <th>Remaining</th>
                      <th>% Used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gapData.items.slice(0, 20).map((g) => {
                      const pct = g.allocated_ugx ? (g.spent_ugx / g.allocated_ugx) * 100 : 0
                      return (
                        <tr key={g.district_id}>
                          <td>{g.district_name}</td>
                          <td className={styles.mono}>{formatUGX(g.allocated_ugx)}</td>
                          <td className={styles.mono}>{formatUGX(g.spent_ugx)}</td>
                          <td className={styles.mono}>{formatUGX(g.remaining_ugx)}</td>
                          <td>
                            <div className={styles.miniBar}>
                              <div className={styles.miniBarFill} style={{ width: `${Math.min(100, pct)}%` }} />
                              <span className={styles.miniBarPct}>{pct.toFixed(0)}%</span>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Expenditure</h2>
        <p className={styles.sectionSubtitle}>Recent expenditure records</p>
        {expLoading && <p className={styles.sectionSubtitle}>Loading…</p>}
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Segment</th>
                <th>Type</th>
                <th>District</th>
                <th>Contract (UGX)</th>
                <th>Actual (UGX)</th>
                <th>Funding</th>
              </tr>
            </thead>
            <tbody>
              {(expenditure?.items ?? []).map((row) => (
                <tr key={row.id}>
                  <td><code className={styles.mono}>{row.segment_code ?? row.segment_id?.slice(0, 8)}</code></td>
                  <td>{row.intervention_type ?? '—'}</td>
                  <td>{row.district_name ?? '—'}</td>
                  <td className={styles.mono}>{row.contract_value_ugx != null ? formatUGX(row.contract_value_ugx) : '—'}</td>
                  <td className={styles.mono}>{row.actual_cost_ugx != null ? formatUGX(row.actual_cost_ugx) : '—'}</td>
                  <td>{row.funding_source ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {expPages > 1 && (
          <div className={styles.pagination}>
            <button type="button" className={styles.btnSecondary} disabled={expPage === 0} onClick={() => setExpPage((p) => p - 1)}>Previous</button>
            <span className={styles.paginationLabel}>Page {expPage + 1} of {expPages}</span>
            <button type="button" className={styles.btnSecondary} disabled={expPage >= expPages - 1} onClick={() => setExpPage((p) => p + 1)}>Next</button>
          </div>
        )}
      </div>

      {benchData && benchData.items.length > 0 && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Cost benchmarking</h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Intervention type</th>
                  <th>Road class</th>
                  <th>Total (UGX)</th>
                  <th>km</th>
                  <th>Cost/km</th>
                  <th>National avg/km</th>
                  <th>% above</th>
                </tr>
              </thead>
              <tbody>
                {benchData.items.map((b, i) => (
                  <tr key={i}>
                    <td>{b.intervention_type}</td>
                    <td>{b.road_class}</td>
                    <td className={styles.mono}>{formatUGX(b.total_ugx)}</td>
                    <td>{b.total_km}</td>
                    <td className={styles.mono}>{formatUGX(b.cost_per_km_ugx)}</td>
                    <td className={styles.mono}>{formatUGX(b.national_avg_per_km_ugx)}</td>
                    <td>{b.pct_above_national}%{b.flag_high ? ' ⚠' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
