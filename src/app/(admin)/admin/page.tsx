import { getDashboardData } from '@/actions/dashboard'
import DashboardCharts from '@/components/admin/DashboardChartsClient'
import { formatCurrency } from '@/lib/utils/formatters'

export default async function AdminDashboardPage() {
  const { sales, promotions, kpis } = await getDashboardData()

  const kpiCards = [
    {
      label: 'Productos Totales',
      value: kpis.totalProducts.toLocaleString('es-VE'),
      description: 'Catálogo activo publicado',
    },
    {
      label: 'Tasa BCV Actual',
      value: kpis.bcvRate
        ? `Bs. ${kpis.bcvRate.toFixed(2)}`
        : 'No disponible',
      description: 'Tipo de cambio de referencia',
    },
    {
      label: 'Alertas de Stock Bajo',
      value: String(kpis.lowStockCount),
      description: kpis.lowStockCount === 1
        ? 'Producto por debajo del umbral'
        : 'Productos por debajo del umbral',
    },
    {
      label: 'Ventas del Mes',
      value: formatCurrency(kpis.monthlyRevenue, 'USD'),
      description: 'Facturación acumulada mensual',
    },
  ]

  return (
    <div className="space-y-8 lg:space-y-10">
      <section className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)] lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Dashboard</p>
            <h2 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-2xl font-black tracking-[-0.04em] text-[#111827] sm:text-3xl">
              Panel administrativo
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#6b7280]">
              Vista general de operación, inventario y rendimiento comercial de Shop Stax.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full border border-[#d1d5db] bg-[#f8fafc] px-3 py-1 text-xs font-semibold text-[#111827]">
            {sales.length} ventas registradas
          </span>
        </div>

        <div className="stx-stagger mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpiCards.map((kpi) => (
            <article key={kpi.label} className="stx-hover-card rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{kpi.label}</p>
              <p style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-2xl font-black tracking-[-0.03em] text-[#111827] sm:text-3xl">
                {kpi.value}
              </p>
              <p className="mt-2 text-xs text-[#6b7280]">{kpi.description}</p>
            </article>
          ))}
        </div>
      </section>
      <DashboardCharts sales={sales} promotions={promotions} kpis={kpis} />
    </div>
  )
}
