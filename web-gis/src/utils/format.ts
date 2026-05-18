/** Format date as "15 Mar 2024" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return String(iso)
  }
}

/** Format number as "UGX 1,200,000" */
export function formatUGX(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '—'
  return 'UGX ' + new Intl.NumberFormat('en-UG', { maximumFractionDigits: 0 }).format(n)
}
