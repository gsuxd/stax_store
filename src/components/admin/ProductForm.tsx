"use client";

import { useState } from "react";
import useProductForm from '@/hooks/useProductForm'
import { Controller, type Control } from "react-hook-form";
import { Plus, Trash2, X, TrendingUp, Lock } from "lucide-react";
import BrandModal from "@/components/admin/BrandModal";
import CategoryModal from "@/components/admin/CategoryModal";
import ImageGalleryUpload from "@/components/admin/ImageGalleryUpload";
import MultiSelectSearch from "@/components/ui/MultiSelectSearch";
import VariantMatrixBuilder from "@/components/admin/VariantMatrixBuilder";
import { type ProductFormValues } from "@/lib/validations/admin";

type SelectOption = {
  id: string;
  name: string;
};

type ProductFormProps = {
  categories: SelectOption[];
  brands: SelectOption[];
  initialData?: unknown;
  soldVariantIds?: Set<string>;
};

type ParsedInitialData = {
  id?: string;
  images?: string[];
  image_url?: string;
  slug?: string;
};

function formatUsd(value: number): string {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function computeProfit(sellPrice: number, cost: number) {
  const amount = sellPrice - cost;
  const percent = cost > 0 ? (amount / cost) * 100 : null;
  return { amount, percent };
}

function ProfitBadge({ amount, percent }: { amount: number; percent: number | null }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
      <TrendingUp size={11} />
      {formatUsd(amount)}
      {percent !== null && <span className="text-emerald-600/80">({percent.toFixed(1)}%)</span>}
    </span>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────

function InnerAttributeBuilder({
  value,
  onChange,
}: {
  value: Record<string, string>;
  onChange: (val: Record<string, string>) => void;
}) {
  const [entries, setEntries] = useState<
    { id: string; key: string; value: string }[]
  >(() => {
    return Object.entries(value || {}).map(([k, v]) => ({
      id: Math.random().toString(),
      key: k,
      value: v as string,
    }));
  });

  const notifyChange = (newEntries: typeof entries) => {
    const newRecord: Record<string, string> = {};
    newEntries.forEach((e) => {
      if (e.key.trim()) {
        newRecord[e.key.trim()] = e.value.trim();
      }
    });
    onChange(newRecord);
  };

  const handleAdd = () => {
    setEntries((prev) => [
      ...prev,
      { id: Math.random().toString(), key: "", value: "" },
    ]);
  };

  const handleRemove = (idToRemove: string) => {
    const newEntries = entries.filter((e) => e.id !== idToRemove);
    setEntries(newEntries);
    notifyChange(newEntries);
  };

  const handleUpdate = (
    id: string,
    field: "key" | "value",
    newValue: string,
  ) => {
    const newEntries = entries.map((e) =>
      e.id === id ? { ...e, [field]: newValue } : e,
    );
    setEntries(newEntries);
    notifyChange(newEntries);
  };

  return (
    <div className="col-span-2 sm:col-span-3 lg:col-span-6 space-y-2 mt-1 rounded-xl border border-dashed border-[#d3d3d3] bg-white p-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Atributos Dinámicos
        </span>
        <button
          type="button"
          onClick={handleAdd}
          className="text-[10px] font-semibold text-[#0047AB] hover:underline"
        >
          + Atributo
        </button>
      </div>
      {entries.length > 0 && (
        <div className="space-y-2 mt-2">
          {entries.map((entry) => (
            <div key={entry.id} className="flex items-center gap-2">
              <input
                value={entry.key}
                onChange={(e) => handleUpdate(entry.id, "key", e.target.value)}
                className="h-8 flex-1 rounded-lg border border-[#d3d3d3] bg-[#f8fafc] px-2 text-xs text-[#1C1C1C] outline-none focus:border-[#0047AB]"
                placeholder="Llave (Ej: Capacidad)"
              />
              <input
                value={entry.value}
                onChange={(e) =>
                  handleUpdate(entry.id, "value", e.target.value)
                }
                className="h-8 flex-1 rounded-lg border border-[#d3d3d3] bg-[#f8fafc] px-2 text-xs text-[#1C1C1C] outline-none focus:border-[#0047AB]"
                placeholder="Valor (Ej: 256GB)"
              />
              <button
                type="button"
                onClick={() => handleRemove(entry.id)}
                className="flex h-8 w-8 shrink-0 items-center justify-center text-red-500 hover:text-red-700 font-bold"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SpecificationsBuilder({
  control,
}: {
  control: Control<ProductFormValues>;
}) {
  return (
    <Controller
      control={control}
      name="specifications"
      render={({ field }) => (
        <InnerAttributeBuilder
          value={field.value || {}}
          onChange={field.onChange}
        />
      )}
    />
  );
}

export default function ProductForm({ categories, brands, initialData, soldVariantIds }: ProductFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    control,
    errors,
    fields,
    append,
    remove,
    replaceVariants,
    categoryOptions,
    brandOptions,
    existingImages,
    setExistingImages,
    setNewFiles,
    isLoading,
    errorMessage,
    successMessage,
    isCategoryModalOpen,
    setIsCategoryModalOpen,
    isBrandModalOpen,
    setIsBrandModalOpen,
    setErrorMessage,
    setSuccessMessage,
    onCategoryCreated,
    onBrandCreated,
    onSubmit,
    isVariantLocked,
  } = useProductForm({ initialData, categories, brands, soldVariantIds });

  const parsedInitialData = initialData as ParsedInitialData | undefined;
  const watchedCategories = watch('categories');
  const watchedSku = watch('sku');

  // onSubmit handled by hook

  return (
    <section className="stx-hover-lift rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-[0_14px_40px_rgba(17,24,39,0.05)]">
      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        onSuccess={(newCategory) => {
          if (newCategory) onCategoryCreated(newCategory);
          setIsCategoryModalOpen(false);
        }}
      />
      <BrandModal
        isOpen={isBrandModalOpen}
        onClose={() => setIsBrandModalOpen(false)}
        onSuccess={(newBrand) => {
          if (newBrand) onBrandCreated(newBrand);
          setIsBrandModalOpen(false);
        }}
      />

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0047AB]">
          Catálogo
        </p>
        <h2
          style={{ fontFamily: "var(--font-display)" }}
          className="text-xl font-black tracking-[-0.04em] text-[#111827] sm:text-2xl"
        >
          {parsedInitialData?.id ? "Editar producto" : "Crear producto"}
        </h2>
        <p className="text-sm leading-6 text-[#4A4A4A]">
          Completa los campos para registrar un nuevo producto en el catálogo.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 grid gap-5 md:grid-cols-2"
      >
        <div className="space-y-2">
          <label
            htmlFor="name"
            className="text-sm font-semibold text-[#1C1C1C]"
          >
            Nombre del Producto
          </label>
          <input
            id="name"
            {...register("name")}
            type="text"
            className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
            placeholder="Ej: Shampoo Hidratante"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="sku" className="text-sm font-semibold text-[#1C1C1C]">
            SKU
          </label>
          <input
            id="sku"
            {...register("sku")}
            type="text"
            className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
            placeholder="Ej: STX-SHAM-001"
          />
          {errors.sku && (
            <p className="mt-1 text-xs text-red-600">{errors.sku.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="price_usd"
            className="text-sm font-semibold text-[#1C1C1C]"
          >
            Precio de venta al público (USD)
          </label>
          <input
            id="price_usd"
            {...register("price_usd")}
            type="number"
            step="0.01"
            className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
            placeholder="0.00"
          />
          {errors.price_usd && (
            <p className="mt-1 text-xs text-red-600">
              {errors.price_usd.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="cost_usd"
            className="text-sm font-semibold text-[#1C1C1C]"
          >
            Precio base / costo (USD)
          </label>
          <input
            id="cost_usd"
            {...register("cost_usd")}
            type="number"
            step="0.01"
            min="0"
            className="h-12 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
            placeholder="0.00"
          />
          {errors.cost_usd && (
            <p className="mt-1 text-xs text-red-600">
              {errors.cost_usd.message}
            </p>
          )}
        </div>

        {(() => {
          const sell = Number(watch("price_usd") || 0);
          const cost = Number(watch("cost_usd") || 0);
          if (sell <= 0 && cost <= 0) return null;
          const profit = computeProfit(sell, cost);
          return (
            <div className="md:col-span-2 -mt-2 flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/50 px-4 py-3 text-sm">
              <span className="font-semibold text-emerald-800">Ganancia neta:</span>
              <ProfitBadge amount={profit.amount} percent={profit.percent} />
              <span className="text-[11px] text-emerald-700/70">
                {formatUsd(sell)} − {formatUsd(cost)}
              </span>
            </div>
          );
        })()}

        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <label className="text-sm font-semibold text-[#1C1C1C]">
              Categorías
            </label>
            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(true)}
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D3D3D3] bg-white text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] hover:shadow-[0_10px_20px_rgba(0,71,171,0.08)]"
              aria-label="Crear categoría"
            >
              +
            </button>
          </div>

          <MultiSelectSearch
            options={categoryOptions}
            selectedIds={Array.isArray(watchedCategories) ? Array.from(watchedCategories) : []}
            onSelect={(newIds) =>
              setValue("categories", newIds, { shouldValidate: true })
            }
            placeholder="Buscar categorías..."
          />

          {errors.categories && (
            <p className="mt-1 text-xs text-red-600">
              {errors.categories.message}
            </p>
          )}
          <p className="text-xs leading-5 text-[#6b7280]">
            Selecciona una o varias categorías para asociarlas al producto.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="brand_id"
            className="text-sm font-semibold text-[#1C1C1C]"
          >
            Marca
          </label>
          <div className="flex gap-2">
            <select
              id="brand_id"
              {...register("brand_id")}
              className="h-12 min-w-0 flex-1 rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 text-sm text-[#1C1C1C] outline-none transition duration-200 placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
            >
              <option value="" disabled>
                Selecciona una marca
              </option>
              {brandOptions.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setIsBrandModalOpen(true)}
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D3D3D3] bg-white text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] hover:shadow-[0_10px_20px_rgba(0,71,171,0.08)]"
              aria-label="Crear marca"
            >
              +
            </button>
          </div>
          {errors.brand_id && (
            <p className="mt-1 text-xs text-red-600">
              {errors.brand_id.message}
            </p>
          )}
        </div>

        <div className="space-y-2 md:col-span-2">
          <label
            htmlFor="description"
            className="text-sm font-semibold text-[#1C1C1C]"
          >
            Descripción
          </label>
          <textarea
            id="description"
            {...register("description")}
            className="min-h-32 w-full rounded-2xl border border-[#d3d3d3] bg-[#f8fafc] px-4 py-3 text-sm text-[#1C1C1C] outline-none transition placeholder:text-[#8A8A8A] focus:border-[#0047AB] focus:bg-white focus:ring-2 focus:ring-[#0047AB]/20"
            placeholder="Describe características, beneficios y uso recomendado del producto."
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="space-y-2 md:col-span-2">
          <label
            htmlFor="image"
            className="text-sm font-semibold text-[#1C1C1C]"
          >
            Imágenes
          </label>
          <ImageGalleryUpload
            existingImages={existingImages}
            onChange={({ existing, newFiles: files }) => {
              setExistingImages(existing);
              setNewFiles(files);
            }}
          />
          <p className="mt-2 text-xs leading-5 text-[#6b7280]">
            Formatos recomendados: JPG, PNG o WEBP. Máximo 7 imágenes.
          </p>
        </div>

        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1C1C1C]">
                Ficha Técnica / Especificaciones
              </h3>
              <p className="text-xs text-[#6b7280]">
                Propiedades globales del producto (Material, Peso, País de
                origen, etc.).
              </p>
            </div>
          </div>
          <SpecificationsBuilder control={control} />
        </div>

        <div className="space-y-6 md:col-span-2">
          <div className="border-t border-slate-100 pt-6">
            <h3 className="text-lg font-bold text-[#1C1C1C] mb-1">
              Gestión de Variantes
            </h3>
            <p className="text-sm text-slate-500 mb-4">
              Usa el constructor para generar la matriz de productos o gestiona
              las variantes actuales.
            </p>
            {fields.some((f) => isVariantLocked(f.id)) ? (
              <div className="mb-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-800">
                <Lock size={14} className="mt-0.5 shrink-0" />
                <p>
                  Algunas variantes tienen ventas asociadas y no pueden
                  eliminarse. Puedes modificar su stock, precio o datos, pero
                  el servidor conservará su identificador para no romper las
                  ventas existentes.
                </p>
              </div>
            ) : null}

            <VariantMatrixBuilder
              baseSku={watchedSku}
              onVariantsGenerated={(newVariants) => {
                const lockedFields = fields.filter((f) => isVariantLocked(f.id));
                if (lockedFields.length > 0) {
                  window.alert(
                    `No puedes reemplazar las variantes: ${lockedFields.length} tienen ventas asociadas y no pueden eliminarse. Quita esa restricción antes de regenerar la matriz.`,
                  );
                  return;
                }
                if (
                  fields.length > 0 &&
                  !window.confirm(
                    "¿Reemplazar las variantes actuales con la nueva matriz?",
                  )
                )
                  return;
                replaceVariants(newVariants);
              }}
            />
          </div>

          <div className="rounded-3xl border border-[#e5e7eb] bg-white overflow-hidden shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50">
              <div>
                <h4 className="text-sm font-bold text-[#1C1C1C]">
                  Variantes Activas
                </h4>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                  Total: {fields.length}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const lockedFields = fields.filter((f) => isVariantLocked(f.id));
                    if (lockedFields.length > 0) {
                      window.alert(
                        `No puedes limpiar todas las variantes: ${lockedFields.length} tienen ventas asociadas y no pueden eliminarse.`,
                      );
                      return;
                    }
                    if (window.confirm("¿Eliminar todas las variantes?"))
                      replaceVariants([]);
                  }}
                  className="inline-flex h-8 items-center px-3 rounded-lg text-[10px] font-bold text-red-500 hover:bg-red-50 transition"
                >
                  <Trash2 size={12} className="mr-1" /> Limpiar Todo
                </button>
                <button
                  type="button"
                  onClick={() =>
                    append({
                      name: "Nueva Variante",
                      sku: "",
                      stock: 0,
                      price_adjustment: 0,
                      cost_usd: 0,
                      attributes: {},
                    })
                  }
                  className="inline-flex h-8 items-center px-3 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-600 hover:border-[#0047AB] hover:text-[#0047AB] transition"
                >
                  <Plus size={12} className="mr-1" /> Añadir Manual
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-125 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-white border-b border-slate-100 z-10">
                  <tr>
                    <th className="px-6 py-3 text-slate-500 font-bold uppercase tracking-wider">
                      Variación / Nombre
                    </th>
                    <th className="px-6 py-3 text-slate-500 font-bold uppercase tracking-wider w-40">
                      SKU
                    </th>
                    <th className="px-6 py-3 text-slate-500 font-bold uppercase tracking-wider w-24">
                      Costo
                    </th>
                    <th className="px-6 py-3 text-slate-500 font-bold uppercase tracking-wider w-24">
                      Precio +
                    </th>
                    <th className="px-6 py-3 text-slate-500 font-bold uppercase tracking-wider w-24">
                      Stock
                    </th>
                    <th className="px-6 py-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {fields.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-12 text-center text-slate-400 italic"
                      >
                        No hay variantes definidas. Usa el generador superior o
                        añade una manualmente.
                      </td>
                    </tr>
                  ) : (
                    fields.map((field, index) => {
                      const variantSell =
                        Number(watch("price_usd") || 0) +
                        Number(watch(`variants.${index}.price_adjustment`) || 0);
                      const variantCost = Number(watch(`variants.${index}.cost_usd`) || 0);
                      const profit = computeProfit(variantSell, variantCost);
                      const showProfit = variantSell > 0 || variantCost > 0;
                      const locked = isVariantLocked(field.id);
                      return (
                        <tr
                          key={field.rhfId}
                          className={`hover:bg-slate-50/50 transition-colors ${locked ? 'bg-amber-50/40' : ''}`}
                        >
                          <td className="px-6 py-4">
                            <input
                              {...register(`variants.${index}.name`)}
                              className="w-full bg-transparent font-semibold text-slate-700 outline-none focus:text-[#0047AB]"
                              placeholder="Nombre de la variante"
                            />
                            {field.attributes &&
                              Object.keys(field.attributes).length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {Object.entries(
                                    field.attributes as Record<string, string>,
                                  ).map(([k, v]) => (
                                    <span
                                      key={k}
                                      className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded"
                                    >
                                      {k}: {v}
                                    </span>
                                  ))}
                                </div>
                              )}
                            {showProfit && (
                              <div className="mt-1.5">
                                <ProfitBadge amount={profit.amount} percent={profit.percent} />
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <input
                              {...register(`variants.${index}.sku`)}
                              className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white focus:border-[#0047AB] outline-none"
                            />
                          </td>
                          <td className="px-6 py-4">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              {...register(`variants.${index}.cost_usd`)}
                              className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white focus:border-[#0047AB] outline-none"
                            />
                          </td>
                          <td className="px-6 py-4">
                            <input
                              type="number"
                              step="0.01"
                              {...register(`variants.${index}.price_adjustment`)}
                              className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white focus:border-[#0047AB] outline-none"
                            />
                          </td>
                          <td className="px-6 py-4">
                            <input
                              type="number"
                              {...register(`variants.${index}.stock`)}
                              className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white focus:border-[#0047AB] outline-none"
                            />
                          </td>
                          <td className="px-6 py-4">
                            {locked ? (
                              <span
                                title="Esta variante tiene ventas asociadas y no puede eliminarse"
                                aria-label="Variante bloqueada por ventas"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-amber-50 text-amber-600"
                              >
                                <Lock size={14} />
                              </span>
                            ) : (
                              <button
                                onClick={() => remove(index)}
                                className="text-slate-300 hover:text-red-500 transition"
                              >
                                <X size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
          {errors.variants?.root && (
            <p className="text-xs text-red-600 font-medium">
              {errors.variants.root.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2 flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-[#0047AB] px-8 text-sm font-bold text-white transition duration-200 hover:bg-[#003380] hover:shadow-[0_10px_20px_rgba(0,71,171,0.2)] disabled:opacity-50 sm:w-auto"
          >
            {isLoading
              ? "Subiendo imágenes..."
              : parsedInitialData?.id
                ? "Guardar Cambios"
                : "Guardar Producto"}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              setErrorMessage(null);
              setSuccessMessage(null);
              reset();
              setNewFiles([]);
              setExistingImages(
                parsedInitialData?.images ||
                  (parsedInitialData?.image_url
                    ? [parsedInitialData.image_url]
                    : []),
              );
            }}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[#D3D3D3] bg-white px-5 text-sm font-semibold text-[#4A4A4A] transition duration-200 hover:border-[#0047AB] hover:bg-[#87CEEB]/35 hover:text-[#0047AB] hover:shadow-[0_10px_20px_rgba(0,71,171,0.08)] disabled:cursor-not-allowed disabled:border-[#e5e7eb] disabled:bg-[#f8fafc] disabled:text-slate-400"
          >
            Limpiar
          </button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="md:col-span-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="md:col-span-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            {successMessage}
          </div>
        ) : null}
      </form>
    </section>
  );
}
