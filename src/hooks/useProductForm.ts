"use client"

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  useForm,
  useFieldArray,
  type Resolver,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { productSchema, type ProductFormValues } from "@/lib/validations/admin";
import { slugify } from "@/lib/utils/formatters";
import { saveProduct } from "@/actions/admin-mutations";
import { useL2Auth } from "@/components/auth/L2AuthProvider";

export default function useProductForm({ initialData, categories, brands, soldVariantIds } : { initialData?: unknown, categories: any[], brands: any[], soldVariantIds?: Set<string> }) {
  const parsedInitialData = initialData as Record<string, any> | undefined;
  const [categoryOptions, setCategoryOptions] = useState(categories);
  const [brandOptions, setBrandOptions] = useState(brands);
  const [existingImages, setExistingImages] = useState<string[]>(
    parsedInitialData?.images || (parsedInitialData?.image_url ? [parsedInitialData.image_url] : []),
  );
  const [newFiles, setNewFiles] = useState<File[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const router = useRouter();
  const { requireL2 } = useL2Auth();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as Resolver<ProductFormValues>,
    defaultValues: initialData || {
      name: "",
      sku: "",
      description: "",
      price_usd: 0,
      cost_usd: 0,
      categories: [],
      brand_id: "",
      variants: [
        {
          name: "Única",
          sku: "",
          attributes: {},
          stock: 0,
          price_adjustment: 0,
          cost_usd: 0,
        },
      ],
    },
  });

  const { register, handleSubmit, setValue, watch, reset, control, formState: { errors } } = form;

  // 2.7: cuando el usuario navega entre productos (mismo hook reutilizado
  // por SPA nav), reset del form con los nuevos initialData. Antes esto
  // quedaba con datos stale y la submit enviaba el producto equivocado.
  //
  // Importante: SOLO se resetea cuando cambia el id del producto. Si las
  // props `categories`/`brands` cambian (p.ej. después de un router.refresh
  // post-save o al crear una marca/categoría inline), NO reseteamos — sólo
  // actualizamos las opciones, conservando los edits del usuario.
  const initialProductId = parsedInitialData?.id ?? null
  useEffect(() => {
    const nextDefaults = (initialData as ProductFormValues | undefined) ?? {
      name: "",
      sku: "",
      description: "",
      price_usd: 0,
      cost_usd: 0,
      categories: [],
      brand_id: "",
      variants: [
        {
          name: "Única",
          sku: "",
          attributes: {},
          stock: 0,
          price_adjustment: 0,
          cost_usd: 0,
        },
      ],
    }
    reset(nextDefaults)
    setExistingImages(
      (initialData as any)?.images || (initialData as any)?.image_url ? [(initialData as any).image_url] : [],
    )
    setNewFiles([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProductId, reset])

  // Sincroniza opciones (categorías / marcas) cuando el padre las refresca
  // sin tocar el form para no perder los cambios en curso.
  useEffect(() => {
    setCategoryOptions(categories)
  }, [categories])

  useEffect(() => {
    setBrandOptions(brands)
  }, [brands])

  const { fields, append, remove, replace: replaceVariants } = useFieldArray<ProductFormValues, 'variants', 'rhfId'>({ control, name: 'variants', keyName: 'rhfId' });

  const watchedCategories = watch('categories');

  const onCategoryCreated = (newCategory: any) => {
    setCategoryOptions((current) => [...current, newCategory]);
    const currentCategories = watchedCategories || [];
    if (!currentCategories.includes(newCategory.id)) {
      setValue('categories', [...currentCategories, newCategory.id], { shouldValidate: true });
    }
    router.refresh();
  };

  const onBrandCreated = (newBrand: any) => {
    setBrandOptions((current) => [...current, newBrand]);
    setValue('brand_id', newBrand.id, { shouldValidate: true });
    router.refresh();
  };

  const onSubmit = async (values: any) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (existingImages.length === 0 && newFiles.length === 0) {
      setErrorMessage('Debes seleccionar al menos una imagen para el producto.');
      return;
    }

    if (!(await requireL2())) return;

    setIsLoading(true);

    try {
      const isEdit = !!parsedInitialData?.id;
      const slugBase = slugify(values.name);
      const slug = isEdit ? parsedInitialData.slug : `${slugBase}-${Date.now()}`;
      await saveProduct({
        id: parsedInitialData?.id,
        slug,
        name: values.name,
        sku: values.sku,
        description: values.description,
        price_usd: values.price_usd,
        cost_usd: values.cost_usd ?? 0,
        brand_id: values.brand_id,
        categories: values.categories,
        specifications: values.specifications || {},
        variants: values.variants,
        existingImages,
        newFiles,
      });

      if (!isEdit) reset();
      setNewFiles([]);
      router.refresh();
      setSuccessMessage(isEdit ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.');
    } catch (error: any) {
      console.error('Error in onSubmit:', error);
      setErrorMessage(error.message || 'Ocurrió un error inesperado. Inténtalo de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  const isVariantLocked = (variantId: string | undefined) =>
    Boolean(variantId && (soldVariantIds?.has(variantId) ?? false))

  return {
    form,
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
    setCategoryOptions,
    brandOptions,
    setBrandOptions,
    existingImages,
    setExistingImages,
    newFiles,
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
  };
}
