'use client'

import dynamic from 'next/dynamic'

// Recharts es enorme (~600KB). Lo cargamos solo en cliente y después del
// first paint para no bloquear el critical rendering path.
const DashboardCharts = dynamic(
  () => import('./DashboardCharts').then((m) => m.default),
  {
    ssr: false,
    loading: () => (
      <div className="h-72 w-full animate-pulse rounded-2xl bg-slate-100/60" />
    ),
  },
)

export default DashboardCharts
