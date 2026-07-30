'use client'

import { useState, useMemo } from 'react'
import { format, startOfDay, startOfWeek, startOfMonth, startOfQuarter, startOfYear } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { SaleDataPoint, PromotionUsageRow, DashboardKpis } from '@/actions/dashboard'

type Period = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'

interface DashboardChartsProps {
  sales: SaleDataPoint[]
  promotions: PromotionUsageRow[]
  kpis: DashboardKpis | null
}

const periodLabels: Record<Period, string> = {
  daily: 'Diario',
  weekly: 'Semanal',
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  yearly: 'Anual',
}

const periodButtons: { value: Period; label: string }[] = [
  { value: 'daily', label: 'Diario' },
  { value: 'weekly', label: 'Semanal' },
  { value: 'monthly', label: 'Mensual' },
  { value: 'quarterly', label: 'Trimestral' },
  { value: 'yearly', label: 'Anual' },
]

function getAggregated(sales: SaleDataPoint[], period: Period) {
  const grouped = new Map<string, { count: number; total: number; profit: number }>()

  const periodStartFn =
    period === 'daily' ? startOfDay :
    period === 'weekly' ? startOfWeek :
    period === 'monthly' ? startOfMonth :
    period === 'yearly' ? startOfYear :
    startOfQuarter

  const labelFormat =
    period === 'daily'
      ? "d MMM"
      : period === 'weekly'
        ? "d MMM"
        : period === 'monthly'
          ? "MMM yyyy"
          : period === 'yearly'
            ? "yyyy"
            : "'Q'Q yyyy"

  for (const s of sales) {
    const date = new Date(s.created_at)
    if (Number.isNaN(date.getTime())) continue
    const key = format(periodStartFn(date, { locale: es }), labelFormat, { locale: es })
    const entry = grouped.get(key) ?? { count: 0, total: 0, profit: 0 }
    entry.count++
    entry.total += s.final_total_usd
    entry.profit += s.net_profit_usd
    grouped.set(key, entry)
  }

  return Array.from(grouped.entries())
    .map(([label, val]) => ({
      label,
      count: val.count,
      total: Math.round(val.total * 100) / 100,
      profit: Math.round(val.profit * 100) / 100,
    }))
    .sort((a, b) => a.label.length - b.label.length || a.label.localeCompare(b.label))
}

const COLORS = ['#0047AB', '#191970', '#87CEEB', '#F5A623', '#27AE60', '#F39C12', '#E74C3C', '#8E44AD']

export default function DashboardCharts({ sales, promotions, kpis }: DashboardChartsProps) {
  const [period, setPeriod] = useState<Period>('monthly')
  const [earningsPeriod, setEarningsPeriod] = useState<Period>('monthly')

  const volumeData = useMemo(() => getAggregated(sales, period), [sales, period])

  const revenueData = useMemo(() => {
    const aggregated = getAggregated(sales, earningsPeriod)
    return aggregated.reduce<{ label: string; total: number }[]>((acc, m) => {
      const prev = acc.length > 0 ? acc[acc.length - 1].total : 0
      const cumulative = prev + m.profit
      acc.push({ label: m.label, total: Math.round(cumulative * 100) / 100 })
      return acc
    }, [])
  }, [sales, earningsPeriod])

  const promotionData = useMemo(() => promotions.slice(0, 8), [promotions])

  const totalNetProfit = sales.reduce((sum, s) => sum + s.net_profit_usd, 0)
  const totalSales = sales.length
  const promoSales = sales.filter((s) => s.promotion_id).length
  const conversionRate = totalSales > 0 ? Math.round((promoSales / totalSales) * 100) : 0

  const mockVolume = [
    { label: 'Ene', count: 24, total: 12800 },
    { label: 'Feb', count: 31, total: 14200 },
    { label: 'Mar', count: 38, total: 16800 },
    { label: 'Abr', count: 42, total: 15300 },
    { label: 'May', count: 35, total: 18100 },
    { label: 'Jun', count: 48, total: 19500 },
  ]

  const mockRevenue = [
    { label: 'Ene', total: 12800 },
    { label: 'Feb', total: 27000 },
    { label: 'Mar', total: 43800 },
    { label: 'Abr', total: 59100 },
    { label: 'May', total: 77200 },
    { label: 'Jun', total: 96700 },
  ]

  const mockPromos = [
    { name: 'Descuento Verano', count: 12, totalDiscount: 2400 },
    { name: 'Black Friday', count: 8, totalDiscount: 5600 },
    { name: '2x1 Seleccionados', count: 5, totalDiscount: 1200 },
    { name: 'Envío Gratis', count: 3, totalDiscount: 450 },
  ]

  const hasSales = sales.length > 0

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Analytics</p>
        <h3 style={{ fontFamily: 'var(--font-display)' }} className="mt-2 text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl">
          Monitoreo de negocio
        </h3>
      </div>

      <div className="stx-stagger grid grid-cols-1 gap-5 xl:grid-cols-2">
        <article className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#111827]">Volumen de ventas</p>
              <p className="mt-1 text-xs text-[#6b7280]">
                Cantidad de ventas por período ({periodLabels[period].toLowerCase()}).
              </p>
            </div>
            <p className="text-sm font-semibold text-[#111827]">{totalSales} ventas</p>
          </div>

          <div className="mb-4 flex gap-1 rounded-xl bg-[#f3f4f6] p-1">
            {periodButtons.map((btn) => (
              <button
                key={btn.value}
                type="button"
                onClick={() => setPeriod(btn.value)}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  period === btn.value
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-[#6b7280] hover:text-[#111827]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={hasSales ? volumeData : mockVolume}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#4b5563', fontSize: 11 }}
                  axisLine={{ stroke: '#d1d5db' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#4b5563', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(17,24,39,0.04)' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #d1d5db',
                    backgroundColor: '#ffffff',
                    color: '#111827',
                  }}
                  formatter={(value: unknown, name: any) => {
                    const label = name === 'count' ? 'Ventas' : 'Ingresos'
                    return name === 'count' ? [String(value), label] : [`$${Number(value).toLocaleString()}`, label]
                  }}
                />
                <Bar dataKey="count" fill="#0047AB" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
          <div className="mb-5 flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#111827]">Ganancias generales</p>
              <p className="mt-1 text-xs text-[#6b7280]">Ganancia neta acumulada (PVP − costo).</p>
            </div>
            <p className="text-sm font-semibold text-[#111827]">
              ${totalNetProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>

          <div className="mb-4 flex gap-1 rounded-xl bg-[#f3f4f6] p-1">
            {periodButtons.filter(b => b.value === 'weekly' || b.value === 'monthly' || b.value === 'yearly' || b.value === 'quarterly').map((btn) => (
              <button
                key={btn.value}
                type="button"
                onClick={() => setEarningsPeriod(btn.value)}
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  earningsPeriod === btn.value
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-[#6b7280] hover:text-[#111827]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={hasSales ? revenueData : mockRevenue}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0047AB" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#0047AB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#4b5563', fontSize: 11 }}
                  axisLine={{ stroke: '#d1d5db' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#4b5563', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value: number) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  cursor={{ stroke: '#9ca3af', strokeWidth: 1 }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #d1d5db',
                    backgroundColor: '#ffffff',
                    color: '#111827',
                  }}
                  formatter={(value: unknown) => [`$${Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Ganancia neta']}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#0047AB"
                  strokeWidth={3}
                  fill="url(#revenueGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)] xl:col-span-2">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#111827]">Conversión de promociones</p>
              <p className="mt-1 text-xs text-[#6b7280]">
                Ventas que aplicaron una promoción.{' '}
                <span className="font-semibold text-[#27AE60]">{conversionRate}%</span> de conversión.
              </p>
            </div>
            <p className="text-sm font-semibold text-[#111827]">{promoSales} de {totalSales}</p>
          </div>

          {hasSales && promotionData.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={promotionData}
                  layout="vertical"
                  margin={{ top: 8, right: 24, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#4b5563', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fill: '#4b5563', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={140}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(17,24,39,0.04)' }}
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #d1d5db',
                      backgroundColor: '#ffffff',
                      color: '#111827',
                    }}
                    formatter={(value: unknown, name: any) => {
                      if (name === 'count') return [String(value), 'Ventas']
                      return [`$${Number(value).toLocaleString()}`, 'Descuento total']
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 8, 8, 0]} maxBarSize={32}>
                    {(promotionData.length > 0 ? promotionData : mockPromos).map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-40 items-center justify-center text-sm text-[#6b7280]">
              {hasSales ? 'Ninguna venta ha usado promociones aún.' : 'Sin datos de promociones.'}
            </div>
          )}
        </article>
      </div>
    </div>
  )
}
