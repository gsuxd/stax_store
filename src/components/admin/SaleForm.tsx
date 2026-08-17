"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useForm,
  useFieldArray,
  useWatch,
  Controller,
  type Resolver,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2 } from "lucide-react";
import SingleSelectSearch from "@/components/ui/SingleSelectSearch";
import { formatCurrency } from "@/lib/utils/formatters";
import useExchangeRate from "@/hooks/useExchangeRate";
import { useCartCalculations } from "@/hooks/useCartCalculations";
import type { PromotionOption } from "@/types/promotions";
import { createSale } from "@/actions/admin-mutations";
import type { Database } from "@/types/database.types";
import { useL2Auth } from "@/components/auth/L2AuthProvider";
import type { PreloadedCart } from "@/app/(admin)/admin/sales/new/page";
import { DELIVERY_ENABLED } from "@/lib/feature-flags";

// ── Types ──────────────────────────────────────────────────────────────────
type Json =
  Database["public"]["Tables"]["product_variant"]["Row"]["attributes"];

type ProductVariant = {
  id: string;
  sku: string | null;
  name: string | null;
  stock: number;
  price_adjustment: number | null;
  attributes: Json;
};

export type SaleProduct = {
  id: string;
  name: string;
  price_usd: number;
  images: string[] | null;
  image_url: string | null;
  product_variant: ProductVariant[];
};

// ── Zod Schema ─────────────────────────────────────────────────────────────
const itemSchema = z.object({
  product_id: z.string().min(1, "Selecciona un producto"),
  variant_id: z.string().min(1, "Selecciona una variante"),
  quantity: z.coerce.number().int().min(1, "Mínimo 1"),
  unit_price: z.number(),
});

const saleSchema = z.object({
  customer_name: z.string().min(1, "Nombre requerido"),
  customer_email: z
    .string()
    .email("Email inválido")
    .or(z.literal(""))
    .optional(),
  customer_phone: z.string().optional(),
  shipping_address: z.string().optional(),
  currency_paid: z.enum(["USD", "VES"]),
  exchange_rate_snapshot: z.coerce.number().min(0).optional(),
  payment_reference: z.string().optional(),
  custom_discount_usd: z.coerce.number().min(0).optional(),
  promotion_id: z.string().uuid().optional().or(z.literal("")),
  promotion_discount_usd: z.coerce.number().min(0).optional(),
  include_iva: z.boolean().optional(),
  include_igtf: z.boolean().optional(),
  payment_type: z.string().optional(),
  delivery_method: z.enum(["nacional", "delivery", "pickup"]).optional(),
  national_carrier: z.string().optional(),
  national_agency_address: z.string().optional(),
  items: z.array(itemSchema).min(1, "Agrega al menos un producto"),
}).superRefine((data, ctx) => {
  if (data.delivery_method === "nacional") {
    if (!data.national_carrier) {
      ctx.addIssue({ code: "custom", path: ["national_carrier"], message: "Selecciona la empresa de envío" });
    }
    if (!data.national_agency_address?.trim()) {
      ctx.addIssue({ code: "custom", path: ["national_agency_address"], message: "Indica la dirección de la agencia" });
    }
  }
});

type SaleFormValues = z.infer<typeof saleSchema>;

// ── Helpers ────────────────────────────────────────────────────────────────

function parseAttributes(attrs: Json): string {
  if (!attrs || typeof attrs !== "object" || Array.isArray(attrs)) return "";
  return Object.entries(attrs as Record<string, string>)
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");
}

// ── Component ──────────────────────────────────────────────────────────────
export default function SaleForm({
  products,
  promotions,
  preloadedCart,
  paymentTypesUsd = [],
  paymentTypesVes = [],
  nationalShippingCompanies = [],
}: {
  products: SaleProduct[];
  promotions: PromotionOption[];
  preloadedCart?: PreloadedCart;
  paymentTypesUsd?: string[];
  paymentTypesVes?: string[];
  nationalShippingCompanies?: string[];
}) {
  const router = useRouter();
  const { requireL2 } = useL2Auth();
  const savedCartId = preloadedCart?.id;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SaleFormValues>({
    resolver: zodResolver(saleSchema) as Resolver<SaleFormValues>,
    defaultValues: {
      currency_paid: "USD",
      include_iva: false,
      include_igtf: false,
      payment_type: "",
      delivery_method: undefined,
      national_carrier: "",
      national_agency_address: "",
      items: [{ product_id: "", variant_id: "", quantity: 1, unit_price: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const watchedItems = useWatch({ control, name: "items" });
  const watchedCurrency = useWatch({ control, name: "currency_paid" });
  const watchedRate = useWatch({ control, name: "exchange_rate_snapshot" });
  const watchedDiscount = useWatch({ control, name: "custom_discount_usd" });
  const watchedPromotionId = useWatch({ control, name: "promotion_id" });
  const promoDiscountAmount = useWatch({ control, name: "promotion_discount_usd" }) || 0;
  const includeIva = useWatch({ control, name: "include_iva" });
  const includeIgtf = useWatch({ control, name: "include_igtf" });
  const paymentType = useWatch({ control, name: "payment_type" });
  const deliveryMethod = useWatch({ control, name: "delivery_method" });
  const isUsdPayment = watchedCurrency === "USD";

  // BCV rate fetched via Server Action
  const {
    rate: bcvRate,
    loading: bcvLoading,
    error: bcvError,
    isManualOverride,
  } = useExchangeRate();

  // ── Auto-fill unit_price when variant changes ─────────────────────────
  const handleVariantChange = useCallback(
    (itemIndex: number, variantId: string, productId: string) => {
      const product = products.find((p) => p.id === productId);
      const variant = product?.product_variant.find((v) => v.id === variantId);
      if (product && variant) {
        const price = product.price_usd + (variant.price_adjustment ?? 0);
        setValue(`items.${itemIndex}.unit_price`, price);
      }
    },
    [products, setValue],
  );

  // ── Derived totals ─────────────────────────────────────────────────────
  const subtotal = (watchedItems ?? []).reduce((sum, item) => {
    return sum + (item.unit_price || 0) * (item.quantity || 0);
  }, 0);

  const customDiscount = Number(watchedDiscount) || 0;
  const promoDiscount = Number(promoDiscountAmount) || 0;
  const afterDiscounts = Math.max(0, subtotal - customDiscount - promoDiscount);
  const ivaAmount = includeIva ? Math.round(afterDiscounts * 0.16 * 100) / 100 : 0;
  const igtfAmount = includeIgtf ? Math.round((afterDiscounts + ivaAmount) * 0.03 * 100) / 100 : 0;
  const finalTotal = afterDiscounts + ivaAmount + igtfAmount;

  const rate = Number(watchedRate) || 1;
  const localTotal = finalTotal * rate;

  // USD payments must not include exchange rate.
  // For non-USD, auto-inject BCV when available and manual override is disabled.
  useEffect(() => {
    if (isUsdPayment) {
      setValue("exchange_rate_snapshot", undefined);
      return;
    }

    if (typeof bcvRate === "number" && !isManualOverride) {
      setValue("exchange_rate_snapshot", bcvRate);
    }
  }, [isUsdPayment, bcvRate, isManualOverride, setValue]);

  // Auto-calculate promotion discount when promotion or subtotal changes
  useEffect(() => {
    if (!watchedPromotionId) {
      setValue("promotion_discount_usd", undefined);
      return;
    }

    const promo = promotions.find((p) => p.id === watchedPromotionId);
    if (!promo) {
      setValue("promotion_discount_usd", undefined);
      return;
    }

    const minThreshold = promo.min_price_threshold ?? 0;
    if (subtotal < minThreshold) {
      setValue("promotion_discount_usd", undefined);
      return;
    }

    let promoDiscount = 0;
    if (promo.discount_type === "PERCENTAGE") {
      promoDiscount = subtotal * (promo.discount_value / 100);
    } else if (promo.discount_type === "FIXED_AMOUNT") {
      promoDiscount = Math.min(promo.discount_value, subtotal);
    }

    setValue("promotion_discount_usd", Math.round(promoDiscount * 100) / 100);
  }, [watchedPromotionId, subtotal, promotions, setValue]);

  // ── Precargar datos desde un carrito guardado ─────────────────────────
  useEffect(() => {
    if (!preloadedCart) return;

    const defaults: SaleFormValues = {
      currency_paid: "USD",
      include_iva: false,
      include_igtf: false,
      payment_type: "",
      delivery_method: undefined,
      national_carrier: "",
      national_agency_address: "",
      customer_name: preloadedCart.customer_name || "",
      customer_phone: preloadedCart.customer_phone || "",
      customer_email: "",
      shipping_address: "",
      payment_reference: "",
      custom_discount_usd: undefined,
      promotion_id: "",
      promotion_discount_usd: undefined,
      exchange_rate_snapshot: undefined,
      items: preloadedCart.items.map((item) => ({
        product_id: item.product_id,
        variant_id: item.variant_id || "",
        quantity: item.quantity,
        unit_price: item.price_usd,
      })),
    };

    reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preloadedCart?.id, reset]);

  // ── Submit ─────────────────────────────────────────────────────────────
  const onSubmit = async (values: SaleFormValues) => {
    if (!(await requireL2())) return;

    try {
      const sale = await createSale({
        customer_name: values.customer_name,
        customer_email: values.customer_email,
        customer_phone: values.customer_phone,
        shipping_address: values.shipping_address,
        currency_paid: values.currency_paid,
        exchange_rate_snapshot: values.currency_paid === "USD" ? null : Number(values.exchange_rate_snapshot) || null,
        payment_reference: values.payment_reference,
        custom_discount_usd: Number(watchedDiscount) || null,
        promotion_id: values.promotion_id || null,
        promotion_discount_usd: Number(promoDiscountAmount) || null,
        include_iva: values.include_iva ?? false,
        include_igtf: values.include_igtf ?? false,
        payment_type: values.payment_type || null,
        delivery_method: values.delivery_method || null,
        national_carrier: values.delivery_method === "nacional" ? values.national_carrier || null : null,
        national_agency_address: values.delivery_method === "nacional" ? values.national_agency_address?.trim() || null : null,
        items: values.items.map((item) => ({
          product_id: item.product_id,
          variant_id: item.variant_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
        })),
        saved_cart_id: savedCartId || null,
      });

      router.replace(`/admin/sales/${sale.id}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error inesperado. Intenta de nuevo."
      alert(message)
    }
  };

  // ── Input class ────────────────────────────────────────────────────────
  const input =
    "h-10 w-full rounded-xl border border-[#d3d3d3] bg-[#f8fafc] px-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20";
  const label = "block text-xs font-semibold text-slate-500 mb-1";
  const errMsg = "mt-1 text-[10px] text-red-600";
  const switchClass = "relative inline-flex h-7 w-12 items-center rounded-full transition duration-200";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* ── Customer ─────────────────────────────────────────────── */}
      <div className="stx-hover-lift rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-[0_8px_24px_rgba(17,24,39,0.04)]">
        <h3 className="mb-5 text-sm font-bold text-[#111827]">
          Datos del Cliente
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={label}>Nombre *</label>
            <input
              {...register("customer_name")}
              placeholder="Sara Pérez"
              className={input}
            />
            {errors.customer_name && (
              <p className={errMsg}>{errors.customer_name.message}</p>
            )}
          </div>
          <div>
            <label className={label}>Email</label>
            <input
              {...register("customer_email")}
              type="email"
              placeholder="sara@email.com"
              className={input}
            />
            {errors.customer_email && (
              <p className={errMsg}>{errors.customer_email.message}</p>
            )}
          </div>
          <div>
            <label className={label}>Teléfono</label>
            <input
              {...register("customer_phone")}
              placeholder="+58 412 000 0000"
              className={input}
            />
          </div>
          <div>
            <label className={label}>Dirección de envío</label>
            <input
              {...register("shipping_address")}
              placeholder="Av. Principal, #12"
              className={input}
            />
          </div>
        </div>
      </div>

      {/* ── Delivery method ──────────────────────────────────────── */}
      {DELIVERY_ENABLED && (
        <div className="stx-hover-lift rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-[0_8px_24px_rgba(17,24,39,0.04)]">
          <h3 className="mb-5 text-sm font-bold text-[#111827]">
            Método de Entrega
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={label}>Método de entrega</label>
              <select {...register("delivery_method")} className={input}>
                <option value="">Seleccionar...</option>
                <option value="nacional">Envío nacional</option>
                <option value="delivery">Delivery</option>
                <option value="pickup">Pickup</option>
              </select>
              {errors.delivery_method && (
                <p className={errMsg}>{errors.delivery_method.message}</p>
              )}
            </div>

            {deliveryMethod === "nacional" && (
              <>
                <div>
                  <label className={label}>Empresa de envío *</label>
                  <select {...register("national_carrier")} className={input}>
                    <option value="">Seleccionar...</option>
                    {nationalShippingCompanies.map((company) => (
                      <option key={company} value={company}>{company}</option>
                    ))}
                  </select>
                  {nationalShippingCompanies.length === 0 && (
                    <p className="mt-1 text-xs text-amber-600">
                      No hay empresas configuradas. Agrégalas en Configuración del sitio.
                    </p>
                  )}
                  {errors.national_carrier && (
                    <p className={errMsg}>{errors.national_carrier.message}</p>
                  )}
                </div>
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className={label}>Dirección de la agencia *</label>
                  <input
                    {...register("national_agency_address")}
                    placeholder="Av. Principal, Edif. Central, Local 1"
                    className={input}
                  />
                  {errors.national_agency_address && (
                    <p className={errMsg}>{errors.national_agency_address.message}</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Payment ──────────────────────────────────────────────── */}
      <div className="stx-hover-lift rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-[0_8px_24px_rgba(17,24,39,0.04)]">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#111827]">Datos de Pago</h3>
          <div>
            {bcvLoading && (
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                Obteniendo tasa...
              </span>
            )}
            {!bcvLoading && bcvError && (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                Tasa no disponible (manual)
              </span>
            )}
            {!bcvLoading && !bcvError && typeof bcvRate === "number" && (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Tasa BCV: {formatCurrency(bcvRate, "VEF")}
              </span>
            )}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={label}>Moneda</label>
            <select {...register("currency_paid")} className={input}>
              {( ["USD", "VES"] as const).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Tipo de pago</label>
            <select {...register("payment_type")} className={input}>
              <option value="">Seleccionar...</option>
              {(isUsdPayment ? paymentTypesUsd : paymentTypesVes).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Tasa de cambio</label>
            <input
              {...register("exchange_rate_snapshot")}
              type="number"
              step="0.01"
              min="0"
              placeholder={isUsdPayment ? "No aplica para USD" : "1.00"}
              disabled={isUsdPayment}
              className={`${input} ${isUsdPayment ? "cursor-not-allowed bg-slate-100 text-slate-400" : ""}`}
            />
          </div>
          <div>
            <label className={label}>Referencia de pago</label>
            <input
              {...register("payment_reference")}
              placeholder="Nro. transferencia"
              className={input}
            />
          </div>
          <div>
            <label className={label}>Descuento personalizado (USD)</label>
            <input
              {...register("custom_discount_usd")}
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              className={input}
            />
          </div>
          <div>
            <label className={label}>Promoción</label>
            <select
              {...register("promotion_id")}
              className={input}
            >
              <option value="">Sin promoción</option>
              {promotions.map((promo) => (
                <option key={promo.id} value={promo.id}>
                  {promo.name} ({promo.discount_type === "PERCENTAGE" ? `${promo.discount_value}%` : `$${promo.discount_value}`})
                </option>
              ))}
            </select>
            {watchedPromotionId && !promoDiscountAmount && (
              <p className="mt-1 text-xs text-amber-600">
                La promoción no aplica (mínimo ${promotions.find((p) => p.id === watchedPromotionId)?.min_price_threshold ?? 0} de subtotal).
              </p>
            )}
            {Number(promoDiscountAmount) > 0 && (
              <p className="mt-1 text-xs text-emerald-600">
                Descuento aplicado: {formatCurrency(Number(promoDiscountAmount), "USD")}
              </p>
            )}
          </div>

          {/* IVA Switch */}
          <div className="flex items-center justify-between rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[#1C1C1C]">IVA (16%)</p>
              <p className="text-xs text-[#6b7280]">Incluir impuesto IVA</p>
            </div>
            <button
              type="button"
              onClick={() => setValue("include_iva", !includeIva)}
              role="switch"
              aria-checked={includeIva}
              className={`${switchClass} ${includeIva ? 'bg-[#0047AB]' : 'bg-slate-200'}`}
            >
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ${includeIva ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>

          {/* IGTF Switch (solo USD) */}
          {isUsdPayment && (
            <div className="flex items-center justify-between rounded-2xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-[#1C1C1C]">IGTF (3%)</p>
                <p className="text-xs text-[#6b7280]">Impuesto a grandes transacciones (USD)</p>
              </div>
              <button
                type="button"
                onClick={() => setValue("include_igtf", !includeIgtf)}
                role="switch"
                aria-checked={includeIgtf}
                className={`${switchClass} ${includeIgtf ? 'bg-[#0047AB]' : 'bg-slate-200'}`}
              >
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition duration-200 ${includeIgtf ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Items ────────────────────────────────────────────────── */}
      <div className="stx-hover-lift rounded-2xl border border-[#e5e7eb] bg-white shadow-[0_8px_24px_rgba(17,24,39,0.04)]">
        <div className="flex items-center justify-between border-b border-[#f1f5f9] px-6 py-4">
          <h3 className="text-sm font-bold text-[#111827]">Productos</h3>
          <button
            type="button"
            onClick={() =>
              append({
                product_id: "",
                variant_id: "",
                quantity: 1,
                unit_price: 0,
              })
            }
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#d3d3d3] bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-[#0047AB] hover:text-[#0047AB]"
          >
            <Plus size={14} /> Agregar ítem
          </button>
        </div>

        {/* Table header */}
        <div className="hidden border-b border-[#f1f5f9] bg-[#f8fafc] px-6 py-3 sm:grid sm:grid-cols-[2fr_2fr_80px_100px_40px] sm:gap-4">
          {["Producto", "Variante", "Cant.", "Precio unit.", ""].map((h) => (
            <span
              key={h}
              className="text-[10px] font-semibold uppercase tracking-widest text-slate-400"
            >
              {h}
            </span>
          ))}
        </div>

        <div className="divide-y divide-[#f1f5f9]">
          {fields.map((field, index) => {
            const selectedProductId = watch(`items.${index}.product_id`);
            const selectedProduct = products.find(
              (p) => p.id === selectedProductId,
            );
            const unitPrice = watch(`items.${index}.unit_price`);
            const qty = watch(`items.${index}.quantity`);

            return (
              <div
                key={field.id}
                className="grid items-start gap-3 px-6 py-4 sm:grid-cols-[2fr_2fr_80px_100px_40px] sm:items-center sm:gap-4"
              >
                {/* Product selector */}
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:hidden">
                    Producto
                  </label>
                  <Controller
                    control={control}
                    name={`items.${index}.product_id`}
                    render={({ field: f }) => (
                      <SingleSelectSearch
                        options={products.map((p) => ({
                          id: p.id,
                          name: p.name,
                        }))}
                        value={f.value}
                        onChange={(val) => {
                          f.onChange(val);
                          setValue(`items.${index}.variant_id`, "");
                          setValue(`items.${index}.unit_price`, 0);
                        }}
                        placeholder="Seleccionar..."
                      />
                    )}
                  />
                  {errors.items?.[index]?.product_id && (
                    <p className={errMsg}>
                      {errors.items[index]?.product_id?.message}
                    </p>
                  )}
                </div>

                {/* Variant selector */}
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:hidden">
                    Variante
                  </label>
                  <Controller
                    control={control}
                    name={`items.${index}.variant_id`}
                    render={({ field: f }) => (
                      <SingleSelectSearch
                        options={
                          selectedProduct?.product_variant.map((v) => ({
                            id: v.id,
                            name: v.sku || "Sin SKU",
                            subtitle: `${parseAttributes(v.attributes) ? `${parseAttributes(v.attributes)} · ` : ""}Stock: ${v.stock}`,
                          })) || []
                        }
                        value={f.value}
                        onChange={(val) => {
                          f.onChange(val);
                          handleVariantChange(index, val, selectedProductId);
                        }}
                        disabled={!selectedProduct}
                        placeholder="Variante..."
                      />
                    )}
                  />
                  {errors.items?.[index]?.variant_id && (
                    <p className={errMsg}>
                      {errors.items[index]?.variant_id?.message}
                    </p>
                  )}
                </div>

                {/* Quantity */}
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:hidden">
                    Cantidad
                  </label>
                  <input
                    {...register(`items.${index}.quantity`)}
                    type="number"
                    min="1"
                    className={input}
                  />
                  {errors.items?.[index]?.quantity && (
                    <p className={errMsg}>
                      {errors.items[index]?.quantity?.message}
                    </p>
                  )}
                </div>

                {/* Unit price (read-only display) */}
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:hidden">
                    Precio unit.
                  </label>
                  <div className="flex h-10 items-center rounded-xl border border-[#e5e7eb] bg-slate-50 px-3 text-sm font-semibold tabular-nums text-slate-700">
                    {formatCurrency(unitPrice ?? 0, "USD")}
                  </div>
                  <p className="mt-0.5 text-right text-[10px] text-slate-400 tabular-nums">
                    = {formatCurrency((unitPrice ?? 0) * (qty ?? 0), "USD")}
                  </p>
                </div>

                {/* Remove */}
                <div className="flex justify-end sm:justify-center">
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-30"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {errors.items?.root && (
          <p className="px-6 pb-4 text-xs text-red-600">
            {errors.items.root.message}
          </p>
        )}

        {/* ── Totals footer ────────────────────────────────────── */}
        <div className="border-t border-[#f1f5f9] bg-[#f8fafc] px-6 py-5">
          <dl className="ml-auto max-w-xs space-y-2">
            <div className="flex justify-between">
              <dt className="text-xs text-slate-500">Subtotal</dt>
              <dd className="text-sm font-semibold tabular-nums">
                {formatCurrency(subtotal, "USD")}
              </dd>
            </div>
            {(Number(watchedDiscount) || 0) > 0 && (
              <div className="flex justify-between">
                <dt className="text-xs text-slate-500">Descuento manual</dt>
                <dd className="text-sm font-semibold tabular-nums text-emerald-600">
                  − {formatCurrency(Number(watchedDiscount) || 0, "USD")}
                </dd>
              </div>
            )}
            {Number(promoDiscountAmount) > 0 && (
              <div className="flex justify-between">
                <dt className="text-xs text-slate-500">Promoción aplicada</dt>
                <dd className="text-sm font-semibold tabular-nums text-emerald-600">
                  − {formatCurrency(Number(promoDiscountAmount), "USD")}
                </dd>
              </div>
            )}
            {includeIva && ivaAmount > 0 && (
              <div className="flex justify-between">
                <dt className="text-xs text-slate-500">IVA (16%)</dt>
                <dd className="text-sm font-semibold tabular-nums text-[#0047AB]">
                  + {formatCurrency(ivaAmount, "USD")}
                </dd>
              </div>
            )}
            {includeIgtf && igtfAmount > 0 && (
              <div className="flex justify-between">
                <dt className="text-xs text-slate-500">IGTF (3%)</dt>
                <dd className="text-sm font-semibold tabular-nums text-amber-600">
                  + {formatCurrency(igtfAmount, "USD")}
                </dd>
              </div>
            )}
            <div className="border-t border-dashed border-slate-200 pt-2" />
            <div className="flex justify-between">
              <dt className="text-sm font-bold text-[#111827]">Total USD</dt>
              <dd className="text-lg font-black tabular-nums text-[#111827]">
                {formatCurrency(finalTotal, "USD")}
              </dd>
            </div>
            {watchedCurrency !== "USD" && rate > 0 && (
              <div className="flex justify-between">
                <dt className="text-xs text-slate-500">
                  Equivalente en {watchedCurrency}
                </dt>
                <dd className="text-sm font-semibold tabular-nums text-[#0047AB]">
                  {formatCurrency(localTotal, "VEF")}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* ── Submit ───────────────────────────────────────────────── */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#0047AB] px-8 text-sm font-bold text-white transition hover:bg-[#003380] hover:shadow-[0_10px_20px_rgba(0,71,171,0.2)] disabled:opacity-50"
        >
          {isSubmitting ? "Registrando venta…" : "Confirmar y Registrar Venta"}
        </button>
      </div>
    </form>
  );
}
