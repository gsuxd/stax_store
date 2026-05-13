"use client";

import { useState, Fragment } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import {
  useForm,
  useFieldArray,
  Controller,
  type Control,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, X } from "lucide-react";
import BrandModal from "@/components/admin/BrandModal";
import CategoryModal from "@/components/admin/CategoryModal";
import ImageGalleryUpload from "@/components/admin/ImageGalleryUpload";
import MultiSelectSearch from "@/components/ui/MultiSelectSearch";
import VariantMatrixBuilder from "@/components/admin/VariantMatrixBuilder";
import { productSchema, type ProductFormValues } from "@/lib/validations/admin";
import { slugify } from "@/lib/utils/formatters";
import type { Database } from "@/types/database.types";

type SelectOption = {
  id: string;
  name: string;
};

type ProductFormProps = {
  categories: SelectOption[];
  brands: SelectOption[];
  initialData?: unknown;
};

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
  control: Control<z.input<typeof productSchema>>;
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

function VariantAttributesBuilder({
  control,
  index,
}: {
  control: Control<z.input<typeof productSchema>>;
  index: number;
}) {
  return (
    <Controller
      control={control}
      name={`variants.${index}.attributes`}
      render={({ field }) => (
        <InnerAttributeBuilder
          value={field.value || {}}
          onChange={field.onChange}
        />
      )}
    />
  );
}

export default function ProductForm({
  categories,
  brands,
  initialData,
}: ProductFormProps) {
  const [categoryOptions, setCategoryOptions] =
    useState<SelectOption[]>(categories);
  const [brandOptions, setBrandOptions] = useState<SelectOption[]>(brands);

  const parsedInitialData = initialData as Record<string, any> | undefined;
  const [existingImages, setExistingImages] = useState<string[]>(
    parsedInitialData?.images ||
      (parsedInitialData?.image_url ? [parsedInitialData.image_url] : []),
  );
  const [newFiles, setNewFiles] = useState<File[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const router = useRouter();

  const supabase = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    control,
    formState: { errors },
  } = useForm<z.input<typeof productSchema>, unknown, ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: initialData || {
      name: "",
      sku: "",
      description: "",
      price_usd: 0,
      categories: [],
      brand_id: "",
      variants: [
        {
          name: "Única",
          sku: "",
          attributes: {},
          stock: 0,
          price_adjustment: 0,
        },
      ],
    },
  });

  const {
    fields,
    append,
    remove,
    replace: replaceVariants,
  } = useFieldArray({
    control,
    name: "variants",
  });

  const watchedCategories = watch("categories");
  const watchedSku = watch("sku");

  const onCategoryCreated = (newCategory: SelectOption) => {
    setCategoryOptions((current) => [...current, newCategory]);
    const currentCategories = watchedCategories || [];
    if (!currentCategories.includes(newCategory.id)) {
      setValue("categories", [...currentCategories, newCategory.id], {
        shouldValidate: true,
      });
    }
    router.refresh();
  };

  const onBrandCreated = (newBrand: SelectOption) => {
    setBrandOptions((current) => [...current, newBrand]);
    setValue("brand_id", newBrand.id, { shouldValidate: true });
    router.refresh();
  };

  const onSubmit = async (values: ProductFormValues) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (existingImages.length === 0 && newFiles.length === 0) {
      setErrorMessage(
        "Debes seleccionar al menos una imagen para el producto.",
      );
      return;
    }

    setIsLoading(true);

    try {
      const sanitizedName = slugify(values.name);
      const uploadedUrls: string[] = [];

      for (const [index, file] of newFiles.entries()) {
        const fileExtension =
          file.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const fileName = `${Date.now()}-${index + 1}-${sanitizedName}.${fileExtension}`;

        const { error: uploadError } = await supabase.storage
          .from("products")
          .upload(fileName, file, { upsert: false });

        if (uploadError) {
          throw new Error(
            `No se pudo subir una imagen: ${uploadError.message}`,
          );
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("products").getPublicUrl(fileName);

        uploadedUrls.push(publicUrl);
      }

      const finalImagesArray = [...existingImages, ...uploadedUrls];

      if (finalImagesArray.length === 0) {
        throw new Error(
          "No se pudo obtener ninguna imagen válida para el producto.",
        );
      }

      const isEdit = !!parsedInitialData?.id;
      const slugBase = slugify(values.name);
      const slug = isEdit
        ? parsedInitialData.slug
        : `${slugBase}-${Date.now()}`;

      const productData = {
        name: values.name,
        sku: values.sku,
        description: values.description,
        price_usd: values.price_usd,
        brand_id: values.brand_id,
        slug,
        image_url: finalImagesArray[0],
        specifications: values.specifications || {},
      } as any;

      let insertedProductId = parsedInitialData?.id;

      if (isEdit) {
        const { error: updateError } = await supabase
          .from("product")
          .update(productData)
          .eq("id", insertedProductId);

        if (updateError)
          throw new Error(
            `No se pudo actualizar el producto: ${updateError.message}`,
          );

        await supabase
          .from("product_category")
          .delete()
          .eq("product_id", insertedProductId);
        await supabase
          .from("product_variant")
          .delete()
          .eq("product_id", insertedProductId);
      } else {
        const { data: insertedProduct, error: insertError } = await supabase
          .from("product")
          .insert(productData)
          .select("id")
          .single();

        if (insertError)
          throw new Error(
            `No se pudo crear el producto: ${insertError.message}`,
          );
        insertedProductId = insertedProduct.id;
      }

      // Insertar categorías
      const productCategoryRows = values.categories.map((categoryId) => ({
        product_id: insertedProductId,
        category_id: categoryId,
      }));

      const { error: categoryRelationError } = await supabase
        .from("product_category")
        .insert(productCategoryRows);

      if (categoryRelationError) {
        throw new Error(
          `No se pudo guardar la relación de categorías: ${categoryRelationError.message}`,
        );
      }

      // Insertar variantes
      const variantRows = values.variants.map((variant) => ({
        product_id: insertedProductId,
        name: variant.name,
        sku: variant.sku,
        attributes:
          Object.keys(variant.attributes || {}).length > 0
            ? variant.attributes
            : {},
        stock: variant.stock,
        price_adjustment: variant.price_adjustment,
      }));

      const { error: variantError } = await supabase
        .from("product_variant")
        .insert(
          variantRows as Database["public"]["Tables"]["product_variant"]["Insert"][],
        );

      if (variantError) {
        throw new Error(
          `No se pudo guardar las variantes: ${variantError.message}`,
        );
      }

      // Guardar imágenes en product_image
      if (isEdit) {
        await supabase
          .from("product_image")
          .delete()
          .eq("product_id", insertedProductId);
      }

      if (finalImagesArray.length > 0) {
        const imageRows = finalImagesArray.map((url, i) => ({
          product_id: insertedProductId,
          image_url: url,
          display_order: i,
        }));

        const { error: imageError } = await supabase
          .from("product_image")
          .insert(imageRows);

        if (imageError) {
          throw new Error(
            `No se pudo guardar las imágenes: ${imageError.message}`,
          );
        }
      }

      if (!isEdit) reset();
      setNewFiles([]);
      router.refresh();
      setSuccessMessage(
        isEdit
          ? "Producto actualizado correctamente."
          : "Producto creado correctamente.",
      );
    } catch (error: any) {
      console.error("Error in onSubmit:", error);
      setErrorMessage(
        error.message || "Ocurrió un error inesperado. Inténtalo de nuevo.",
      );
    } finally {
      setIsLoading(false);
    }
  };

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
            Precio en USD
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
            selectedIds={watchedCategories || []}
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
            <p className="text-sm text-slate-500 mb-6">
              Usa el constructor para generar la matriz de productos o gestiona
              las variantes actuales.
            </p>

            <VariantMatrixBuilder
              baseSku={watchedSku}
              onVariantsGenerated={(newVariants) => {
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
                        colSpan={5}
                        className="px-6 py-12 text-center text-slate-400 italic"
                      >
                        No hay variantes definidas. Usa el generador superior o
                        añade una manualmente.
                      </td>
                    </tr>
                  ) : (
                    fields.map((field, index) => (
                      <tr
                        key={field.id}
                        className="hover:bg-slate-50/50 transition-colors"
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
                          <button
                            onClick={() => remove(index)}
                            className="text-slate-300 hover:text-red-500 transition"
                          >
                            <X size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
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
