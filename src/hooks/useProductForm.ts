"use client"

import { useState, useMemo } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import {
  useForm,
  useFieldArray,
  Controller,
  type Control,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { productSchema, type ProductFormValues } from "@/lib/validations/admin";
import { slugify } from "@/lib/utils/formatters";

export default function useProductForm({ initialData, categories, brands } : { initialData?: unknown, categories: any[], brands: any[] }) {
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

  const supabase = useMemo(() => createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  ), []);

  const form = useForm<ProductFormValues>({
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

  const { register, handleSubmit, setValue, watch, reset, control, formState: { errors } } = form;

  const { fields, append, remove, replace: replaceVariants } = useFieldArray<ProductFormValues, 'variants'>({ control, name: 'variants' });

  const watchedCategories = watch('categories');
  const watchedSku = watch('sku');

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

    setIsLoading(true);

    try {
      const sanitizedName = slugify(values.name);
      const uploadedUrls: string[] = [];

      for (const [index, file] of newFiles.entries()) {
        const fileExtension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
        const fileName = `${Date.now()}-${index + 1}-${sanitizedName}.${fileExtension}`;

        const { error: uploadError } = await supabase.storage.from('products').upload(fileName, file, { upsert: false });

        if (uploadError) {
          throw new Error(`No se pudo subir una imagen: ${uploadError.message}`);
        }

        const { data } = supabase.storage.from('products').getPublicUrl(fileName);
        uploadedUrls.push(data.publicUrl);
      }

      const finalImagesArray = [...existingImages, ...uploadedUrls];

      if (finalImagesArray.length === 0) {
        throw new Error('No se pudo obtener ninguna imagen válida para el producto.');
      }

      const isEdit = !!parsedInitialData?.id;
      const slugBase = slugify(values.name);
      const slug = isEdit ? parsedInitialData.slug : `${slugBase}-${Date.now()}`;

      const productData: any = {
        name: values.name,
        sku: values.sku,
        description: values.description,
        price_usd: values.price_usd,
        brand_id: values.brand_id,
        slug,
        image_url: finalImagesArray[0],
        specifications: values.specifications || {},
      };

      let insertedProductId = parsedInitialData?.id;

      if (isEdit) {
        const { error: updateError } = await supabase.from('product').update(productData).eq('id', insertedProductId);
        if (updateError) throw new Error(`No se pudo actualizar el producto: ${updateError.message}`);

        await supabase.from('product_category').delete().eq('product_id', insertedProductId);
        await supabase.from('product_variant').delete().eq('product_id', insertedProductId);
      } else {
        const { data: insertedProduct, error: insertError } = await supabase.from('product').insert(productData).select('id').single();
        if (insertError) throw new Error(`No se pudo crear el producto: ${insertError.message}`);
        insertedProductId = insertedProduct.id;
      }

      const productCategoryRows = values.categories.map((categoryId: string) => ({ product_id: insertedProductId, category_id: categoryId }));
      const { error: categoryRelationError } = await supabase.from('product_category').insert(productCategoryRows);
      if (categoryRelationError) throw new Error(`No se pudo guardar la relación de categorías: ${categoryRelationError.message}`);

      const variantRows = values.variants.map((variant: any) => ({ product_id: insertedProductId, name: variant.name, sku: variant.sku, attributes: Object.keys(variant.attributes || {}).length > 0 ? variant.attributes : {}, stock: variant.stock, price_adjustment: variant.price_adjustment }));
      const { error: variantError } = await supabase.from('product_variant').insert(variantRows as any[]);
      if (variantError) throw new Error(`No se pudo guardar las variantes: ${variantError.message}`);

      if (isEdit) {
        await supabase.from('product_image').delete().eq('product_id', insertedProductId);
      }

      if (finalImagesArray.length > 0) {
        const imageRows = finalImagesArray.map((url, i) => ({ product_id: insertedProductId, image_url: url, display_order: i }));
        const { error: imageError } = await supabase.from('product_image').insert(imageRows);
        if (imageError) throw new Error(`No se pudo guardar las imágenes: ${imageError.message}`);
      }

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
  };
}
