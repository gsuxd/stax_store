'use client'

import {
	Bar,
	BarChart,
	CartesianGrid,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from 'recharts'

export interface ChartDataPoint {
	name: string
	total: number
}

// Representa el tipado estricto de lo que devolvería Supabase (o cualquier API)
export interface SupabaseMetricRow {
	label: string
	value: string | number | null
}

export interface DashboardChartsProps {
	// Fallback por si la promesa o el retorno es null
	rawRevenueData?: SupabaseMetricRow[] | null
	rawSessionsData?: SupabaseMetricRow[] | null
}

// Mocks actuales como fallback si no hay datos de BD
const mockRevenue = [
	{ month: 'Nov', revenue: 32000 },
	{ month: 'Dic', revenue: 36800 },
	{ month: 'Ene', revenue: 40150 },
	{ month: 'Feb', revenue: 38900 },
	{ month: 'Mar', revenue: 44780 },
	{ month: 'Abr', revenue: 48920 },
]

const mockSessions = [
	{ day: 'Lun', sessions: 1180 },
	{ day: 'Mar', sessions: 1325 },
	{ day: 'Mié', sessions: 1240 },
	{ day: 'Jue', sessions: 1490 },
	{ day: 'Vie', sessions: 1610 },
	{ day: 'Sáb', sessions: 1435 },
	{ day: 'Dom', sessions: 1370 },
]

export default function DashboardCharts({ rawRevenueData, rawSessionsData }: DashboardChartsProps = {}) {
	// 1. Fallback explícito: (data || [])
	// 2. Mapeo Seguro: convertir cadenas a números usando Number()
	const revenueData: ChartDataPoint[] = (rawRevenueData || []).map((row) => ({
		name: row.label,
		total: Number(row.value) || 0,
	}))

	const sessionsData: ChartDataPoint[] = (rawSessionsData || []).map((row) => ({
		name: row.label,
		total: Number(row.value) || 0,
	}))

	// Fallback a los mocks si la BD aún no tiene datos
	const finalRevenue: ChartDataPoint[] = revenueData.length > 0 
		? revenueData 
		: mockRevenue.map(m => ({ name: m.month, total: m.revenue }))

	const finalSessions: ChartDataPoint[] = sessionsData.length > 0 
		? sessionsData 
		: mockSessions.map(m => ({ name: m.day, total: m.sessions }))

	return (
		<section className="space-y-4">
			<div>
				<p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Analytics</p>
				<h3 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
					Monitoreo de negocio
				</h3>
			</div>

			<div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
				<article className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
					<div className="mb-5 flex items-end justify-between gap-3">
						<div>
							<p className="text-sm font-semibold text-[#111827]">Ingresos (6 meses)</p>
							<p className="mt-1 text-xs text-[#6b7280]">Comparativo mensual de facturación estimada.</p>
						</div>
						<p className="text-sm font-semibold text-[#111827]">$240,550</p>
					</div>

					<div className="h-72 w-full">
						<ResponsiveContainer width="100%" height="100%">
							<BarChart data={finalRevenue} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
								<XAxis dataKey="name" tick={{ fill: '#4b5563', fontSize: 12 }} axisLine={{ stroke: '#d1d5db' }} tickLine={false} />
								<YAxis
									tick={{ fill: '#4b5563', fontSize: 12 }}
									axisLine={false}
									tickLine={false}
									tickFormatter={(value: number) => `$${(value / 1000).toFixed(0)}k`}
								/>
								<Tooltip
									cursor={{ fill: 'rgba(17,24,39,0.04)' }}
									contentStyle={{
										borderRadius: 12,
										border: '1px solid #d1d5db',
										backgroundColor: '#ffffff',
										color: '#111827',
									}}
									formatter={(value: unknown) => [`$${Number(value).toLocaleString()}`, 'Ingresos']}
								/>
								<Bar dataKey="total" fill="#111827" radius={[8, 8, 0, 0]} maxBarSize={42} />
							</BarChart>
						</ResponsiveContainer>
					</div>
				</article>

				<article className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
					<div className="mb-5 flex items-end justify-between gap-3">
						<div>
							<p className="text-sm font-semibold text-[#111827]">Sesiones (última semana)</p>
							<p className="mt-1 text-xs text-[#6b7280]">Tráfico diario del panel y storefront.</p>
						</div>
						<p className="text-sm font-semibold text-[#111827]">9,650</p>
					</div>

					<div className="h-72 w-full">
						<ResponsiveContainer width="100%" height="100%">
							<LineChart data={finalSessions} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
								<CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
								<XAxis dataKey="name" tick={{ fill: '#4b5563', fontSize: 12 }} axisLine={{ stroke: '#d1d5db' }} tickLine={false} />
								<YAxis tick={{ fill: '#4b5563', fontSize: 12 }} axisLine={false} tickLine={false} />
								<Tooltip
									cursor={{ stroke: '#9ca3af', strokeWidth: 1 }}
									contentStyle={{
										borderRadius: 12,
										border: '1px solid #d1d5db',
										backgroundColor: '#ffffff',
										color: '#111827',
									}}
									formatter={(value: unknown) => [Number(value).toLocaleString(), 'Sesiones']}
								/>
								<Line
									type="monotone"
									dataKey="total"
									stroke="#1f2937"
									strokeWidth={3}
									dot={{ r: 4, fill: '#111827' }}
									activeDot={{ r: 6, fill: '#000000' }}
								/>
							</LineChart>
						</ResponsiveContainer>
					</div>
				</article>
			</div>
		</section>
	)
}