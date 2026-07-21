"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Eye, Plus } from "lucide-react";
import type { Database } from "@/types/database.types";
import { formatCurrency } from "@/lib/utils/formatters";
import AdminHeader from "@/components/ui/AdminHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import MultiSelectSearch from "@/components/ui/MultiSelectSearch";

type SaleStatus = Database["public"]["Enums"]["sale_status"];

const STATUS_OPTIONS: { value: SaleStatus | ''; label: string }[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'pagado', label: 'Pagado' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'completado', label: 'Completado' },
  { value: 'cancelado', label: 'Cancelado' },
]

const CURRENCY_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Todas las monedas' },
  { value: 'USD', label: 'USD' },
  { value: 'VES', label: 'VES' },
]

type Sale = {
  id: string;
  created_at: string | null;
  final_total_usd: number;
  currency_paid: string | null;
  status: SaleStatus | null;
  customer_profile: {
    full_name: string;
  } | null;
};

type CustomerOption = {
  id: string;
  name: string;
};


function shortId(id: string) {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

export default function SalesHubClient({ sales, customers = [], pagination }: { sales: Sale[]; customers?: CustomerOption[]; pagination?: { page: number; perPage: number; total?: number } }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()

  const perPageOptions = [10, 20, 50]
  const statusFilter = searchParams?.get('status') || ''
  const currencyFilter = searchParams?.get('currency') || ''
  const selectedCustomerIds = searchParams?.get('customers')?.split(',').filter(Boolean) || []

  const buildHref = ({
    newPage = page,
    nextPerPage = perPage,
    nextStatus = statusFilter,
    nextCurrency = currencyFilter,
    nextCustomers = selectedCustomerIds,
  }: {
    newPage?: number
    nextPerPage?: number
    nextStatus?: string
    nextCurrency?: string
    nextCustomers?: string[]
  } = {}) => {
    const params = new URLSearchParams(searchParams?.toString() || '')
    params.set('page', String(newPage))
    params.set('perPage', String(nextPerPage))

    if (nextStatus) params.set('status', nextStatus)
    else params.delete('status')

    if (nextCurrency) params.set('currency', nextCurrency)
    else params.delete('currency')

    if (nextCustomers.length > 0) params.set('customers', nextCustomers.join(','))
    else params.delete('customers')

    const queryString = params.toString()
    return queryString ? `${pathname}?${queryString}` : pathname
  }

  const page = pagination?.page ?? parseInt(searchParams?.get('page') || '1', 10)
  const perPage = pagination?.perPage ?? parseInt(searchParams?.get('perPage') || '20', 10)
  const total = pagination?.total
  const totalPages = total ? Math.max(1, Math.ceil((total || 0) / perPage)) : undefined
  return (
    <div className="space-y-6">
      {/* Header */}
      <AdminHeader
        title="Gestión de Ventas"
        description={`${sales.length} ${sales.length === 1 ? "venta registrada" : "ventas registradas"}`}
        actionButton={
          <Link
            href="/admin/sales/new"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0047AB] px-5 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(0,71,171,0.2)] transition duration-200 hover:bg-[#003380] focus:outline-none focus:ring-2 focus:ring-[#0047AB]/20 focus:ring-offset-2"
          >
            <Plus size={16} /> Nueva Venta
          </Link>
        }
      />

      {/* Table */}
      <div className="stx-hover-lift overflow-hidden rounded-3xl border border-[#e5e7eb] bg-white shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
        <div className="border-b border-[#f1f5f9] bg-[#f8fafc] px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="stx-stagger grid gap-3 sm:grid-cols-2 lg:min-w-[480px]">
              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Clientes
                </span>
                <MultiSelectSearch
                  options={customers}
                  selectedIds={selectedCustomerIds}
                  onSelect={(nextIds) => router.push(buildHref({ newPage: 1, nextCustomers: nextIds }))}
                  placeholder="Buscar por nombre o DNI..."
                  noOptionsMessage="No se encontraron clientes"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Estado
                </span>
                <select
                  value={statusFilter}
                  onChange={(event) => router.push(buildHref({ newPage: 1, nextStatus: event.target.value }))}
                  className="h-11 w-full rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm text-[#1C1C1C] outline-none transition focus:border-[#0047AB] focus:ring-2 focus:ring-[#0047AB]/20"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value || 'all-statuses'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Moneda
                </span>
                <select
                  value={currencyFilter}
                  onChange={(event) => router.push(buildHref({ newPage: 1, nextCurrency: event.target.value }))}
                  className="h-11 w-full rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm text-[#1C1C1C] outline-none transition focus:border-[#0047AB] focus:ring-2 focus:ring-[#0047AB]/20"
                >
                  {CURRENCY_OPTIONS.map((option) => (
                    <option key={option.value || 'all-currencies'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-2">
              {(statusFilter || currencyFilter) ? (
                <Link
                  href={buildHref({ newPage: 1, nextStatus: '', nextCurrency: '' })}
                  className="inline-flex h-11 w-full items-center justify-center rounded-2xl border border-[#d3d3d3] bg-white px-4 text-sm font-semibold text-[#4a4a4a] transition hover:border-[#0047AB] hover:text-[#0047AB] sm:w-auto"
                >
                  Limpiar filtros
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {sales.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-7 w-7 text-slate-400"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
                />
              </svg>
            </div>
            <p className="text-sm font-semibold text-[#111827]">
              Sin ventas todavía
            </p>
            <p className="max-w-xs text-xs text-[#6b7280]">
              Las ventas procesadas aparecerán aquí automáticamente.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-170 border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#f1f5f9] bg-[#f8fafc]">
                  {[
                    "ID",
                    "Cliente",
                    "Total USD",
                    "Moneda",
                    "Estado",
                    "Acciones",
                  ].map((col) => (
                    <th
                      key={col}
                      className="px-6 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="border-b border-[#f1f5f9] transition-colors last:border-0 hover:bg-[#f8fafc]"
                  >
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs font-semibold text-[#111827]">
                        {shortId(sale.id)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {sale.customer_profile ? (
                        <span className="font-medium text-slate-800">
                          {sale.customer_profile.full_name}
                        </span>
                      ) : (
                        <span className="text-xs italic text-slate-400">
                          Sin cliente
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold tabular-nums text-[#111827]">
                        {formatCurrency(sale.final_total_usd, "USD")}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase text-slate-600">
                        {sale.currency_paid ?? "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={sale.status} type="sale" />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/sales/${sale.id}`}
                        className="inline-flex rounded-lg p-2 text-slate-400 transition-colors hover:bg-[#0047AB]/10 hover:text-[#0047AB]"
                        title="Ver detalle"
                      >
                        <Eye size={18} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {pagination ? (
        <div className="mt-4 space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#e5e7eb] bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-2">
            <div className="text-sm text-slate-600">
              Página {page}
              {totalPages ? ` de ${totalPages}` : ''}
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#e5e7eb] bg-white px-3 py-2">
              <span className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                Por página
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {perPageOptions.map((opt) => (
                  <Link
                    key={opt}
                    href={buildHref({ newPage: 1, nextPerPage: opt })}
                    className={`inline-flex items-center justify-center rounded-xl px-3 py-1.5 text-sm font-medium transition ${
                      perPage === opt
                        ? 'bg-[#0047AB] text-white shadow-sm'
                        : 'border border-[#d3d3d3] bg-white text-[#4a4a4a] hover:border-[#0047AB] hover:text-[#0047AB]'
                    }`}
                  >
                    {opt}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
            {page > 1 ? (
              <Link
                href={buildHref({ newPage: page - 1, nextPerPage: perPage })}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#d3d3d3] bg-white px-3 py-2 text-sm font-medium text-[#4a4a4a] transition hover:border-[#0047AB] hover:text-[#0047AB]"
              >
                Anterior
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm text-slate-400">
                Anterior
              </span>
            )}
            {totalPages
              ? Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const p = Math.max(1, Math.min(totalPages, page - 2 + i))
                  return (
                    <Link
                      key={p}
                      href={buildHref({ newPage: p, nextPerPage: perPage })}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-sm transition ${
                        p === page
                          ? 'bg-[#0047AB] text-white shadow-sm'
                          : 'border border-[#e5e7eb] bg-white text-[#4a4a4a] hover:border-[#0047AB] hover:text-[#0047AB]'
                      }`}
                    >
                      {p}
                    </Link>
                  )
                })
              : null}
            {(!totalPages || page < (totalPages || 0)) ? (
              <Link
                href={buildHref({ newPage: page + 1, nextPerPage: perPage })}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#0047AB] px-3 py-2 text-sm font-medium text-white transition hover:bg-[#003380]"
              >
                Siguiente
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm text-slate-400">
                Siguiente
              </span>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
