import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AdminImageStudioPreview,
  type StudioPreviewKind,
} from '@/features/admin/components/AdminImageStudioPreview';
import { ApiClientError } from '@/services/api-client';
import {
  createProduct,
  createProductVariant,
  deleteOrArchiveProduct,
  deleteProductImage,
  deleteProductVariant,
  fetchAdminProductDetail,
  fetchAdminProducts,
  fetchCategories,
  setPrimaryProductImage,
  updateProduct,
  updateProductStatus,
  uploadProductImages,
} from '@/services/products.service';
import type { ProductItem, ProductStatus } from '@/types/product.types';
import { formatIDR } from '@/utils/currency';
import {
  convertImageToWebp,
  removeBackgroundWithAI,
  removeSolidBackgroundInstant,
  type CutoutMode,
} from '@/utils/image-cutout';
import { resolveAssetUrl } from '@/utils/media';

interface StagedImage {
  id: string;
  rawFile: File;
  processedFile: File;
  previewUrl: string;
  mode: CutoutMode;
}

const SIZE_PRESETS: Record<StudioPreviewKind, string[]> = {
  tops: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  bottoms: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  shoes: ['37', '38', '39', '40', '41', '42', '43'],
  accessories: ['One Size', 'S', 'M', 'L', 'XL'],
  outfit: ['One Size'],
};

const DEFAULT_SIZES: Record<StudioPreviewKind, string[]> = {
  tops: ['S', 'M', 'L', 'XL'],
  bottoms: ['S', 'M', 'L', 'XL'],
  shoes: ['38', '39', '40'],
  accessories: ['One Size'],
  outfit: ['One Size'],
};

function resolvePreviewKind(subcategorySlug?: string): StudioPreviewKind {
  const slug = (subcategorySlug ?? '').toLowerCase();
  if (slug === 'tops') return 'tops';
  if (slug === 'bottoms') return 'bottoms';
  if (slug === 'shoes') return 'shoes';
  if (slug === 'accessories') return 'accessories';
  return 'tops';
}

function detectAccessoryGroupLabel(productName: string): string {
  const text = productName.toLowerCase();
  if (
    /glass|frame|aviator|optical|sunglass|kacamata|cap|hat|beanie|beret|scarf|topi|syal/.test(
      text,
    )
  ) {
    return 'Auto: Mannequin Display (Head/Eyewear)';
  }
  if (/watch|timepiece|chrono|jam/.test(text)) {
    return 'Auto: Direct Display (Watches)';
  }
  return 'Auto: Direct Display (Bags / Leather)';
}

export function AdminProductsPage() {
  const queryClient = useQueryClient();

  const [activeSection, setActiveSection] = useState<'list' | 'editor'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProductStatus>('ALL');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [status, setStatus] = useState<ProductStatus>('ACTIVE');

  // Upload-first staged images (available BEFORE creating product, and for pre-cutout when editing)
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [selectedStagedId, setSelectedStagedId] = useState<string | null>(null);
  const [primaryStagedId, setPrimaryStagedId] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [aiProgress, setAiProgress] = useState<number | null>(null);

  // Quick Variant Chips for 1-click multi-size creation
  const [quickSizes, setQuickSizes] = useState<string[]>([
    'S',
    'M',
    'L',
    'XL',
  ]);
  const [customQuickSize, setCustomQuickSize] = useState('');
  const [quickColor, setQuickColor] = useState('Black');
  const [quickStockPerSize, setQuickStockPerSize] = useState('10');

  // Manual variant editor (in Edit mode)
  const [variantSize, setVariantSize] = useState('');
  const [variantColor, setVariantColor] = useState('');
  const [variantSku, setVariantSku] = useState('');
  const [variantPrice, setVariantPrice] = useState('');
  const [variantStock, setVariantStock] = useState('10');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const {
    data: productsResponse,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-products', search, statusFilter],
    queryFn: () =>
      fetchAdminProducts({
        limit: 100,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      }),
  });

  const { data: editingProduct, refetch: refetchEditing } = useQuery({
    queryKey: ['admin-product-detail', editingProductId],
    queryFn: () => fetchAdminProductDetail(editingProductId!),
    enabled: Boolean(editingProductId),
  });

  const products = productsResponse?.data ?? [];
  const selectedCategory =
    categories.find((c) => c.id === categoryId) ?? categories[0];
  const subcategories = useMemo(
    () => selectedCategory?.subcategories ?? [],
    [selectedCategory],
  );
  const activeSubcategory =
    subcategories.find((s) => s.id === subcategoryId) ?? subcategories[0];
  const previewKind = resolvePreviewKind(activeSubcategory?.slug);

  const activeStagedImage =
    stagedImages.find((img) => img.id === selectedStagedId) ??
    stagedImages[0] ??
    null;

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      stagedImages.forEach((img) => {
        if (img.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(img.previewUrl);
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearStagedImages() {
    stagedImages.forEach((img) => {
      if (img.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(img.previewUrl);
      }
    });
    setStagedImages([]);
    setSelectedStagedId(null);
    setPrimaryStagedId(null);
    setAiProgress(null);
  }

  function applySubcategoryDefaults(nextSubSlug?: string) {
    const nextKind = resolvePreviewKind(nextSubSlug);
    setQuickSizes(DEFAULT_SIZES[nextKind]);
  }

  function resetToCreateMode(openEditor = true) {
    setEditingProductId(null);
    setName('');
    setDescription('');
    const firstCat = categories[0];
    const firstSub = firstCat?.subcategories[0];
    setCategoryId(firstCat?.id ?? '');
    setSubcategoryId(firstSub?.id ?? '');
    setPrice('');
    setStatus('ACTIVE');
    applySubcategoryDefaults(firstSub?.slug);
    setQuickColor('Black');
    setQuickStockPerSize('10');
    clearStagedImages();
    setFormError(null);
    setFeedback(null);
    if (openEditor) {
      setActiveSection('editor');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function startEdit(product: ProductItem) {
    setEditingProductId(product.id);
    setName(product.name);
    setDescription(product.description);
    setCategoryId(product.category.id);
    setSubcategoryId(product.subcategory.id);
    setPrice(String(product.basePrice));
    setStatus(product.status);
    clearStagedImages();
    setFormError(null);
    setFeedback(null);
    setActiveSection('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function refreshAll() {
    await queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    await queryClient.invalidateQueries({
      queryKey: ['admin-products-for-outfits'],
    });
    await queryClient.invalidateQueries({ queryKey: ['public-products'] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    if (editingProductId) {
      await refetchEditing();
    }
  }

  async function runCutoutOnFile(file: File, mode: CutoutMode) {
    if (mode === 'ai') {
      return removeBackgroundWithAI(file, (pct) => setAiProgress(pct));
    }
    if (mode === 'instant') {
      return removeSolidBackgroundInstant(file);
    }
    return convertImageToWebp(file);
  }

  async function handleStageFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    setFormError(null);
    setFeedback(null);
    setIsProcessingImage(true);
    setAiProgress(null);

    // Tops, Bottoms, Shoes & Accessories all default to Instant transparent cutout
    // so uploads immediately blend into the 3D hanging rails, LED shoe shelves & dark spotlight alcoves
    const defaultMode: CutoutMode = 'instant';

    try {
      const newlyStaged: StagedImage[] = [];
      for (const rawFile of files.slice(0, 10 - stagedImages.length)) {
        const processed = await runCutoutOnFile(rawFile, defaultMode);
        newlyStaged.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          rawFile,
          processedFile: processed.file,
          previewUrl: processed.previewUrl,
          mode: processed.mode,
        });
      }

      if (newlyStaged.length > 0) {
        setStagedImages((prev) => [...prev, ...newlyStaged]);
        setSelectedStagedId(newlyStaged[0].id);
        setPrimaryStagedId((prev) => prev ?? newlyStaged[0].id);
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Failed to prepare image. Use JPG, PNG, or WebP up to 5 MB.',
      );
    } finally {
      setIsProcessingImage(false);
      setAiProgress(null);
    }
  }

  async function handleSwitchStagedCutout(nextMode: CutoutMode) {
    if (!activeStagedImage) return;
    setFormError(null);
    setIsProcessingImage(true);
    setAiProgress(nextMode === 'ai' ? 5 : null);
    try {
      const processed = await runCutoutOnFile(
        activeStagedImage.rawFile,
        nextMode,
      );
      setStagedImages((prev) =>
        prev.map((item) => {
          if (item.id !== activeStagedImage.id) return item;
          if (item.previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(item.previewUrl);
          }
          return {
            ...item,
            processedFile: processed.file,
            previewUrl: processed.previewUrl,
            mode: nextMode,
          };
        }),
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Cutout failed. You can switch to Instant Cutout or Original.',
      );
    } finally {
      setIsProcessingImage(false);
      setAiProgress(null);
    }
  }

  function removeStagedImage(id: string) {
    setStagedImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      const next = prev.filter((i) => i.id !== id);
      if (selectedStagedId === id) {
        setSelectedStagedId(next[0]?.id ?? null);
      }
      if (primaryStagedId === id) {
        setPrimaryStagedId(next[0]?.id ?? null);
      }
      return next;
    });
  }

  function toggleQuickSize(size: string) {
    setQuickSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  }

  function handleAddCustomQuickSize() {
    const trimmed = customQuickSize.trim().toUpperCase();
    if (!trimmed) return;
    setQuickSizes((prev) =>
      prev.includes(trimmed) ? prev : [...prev, trimmed],
    );
    setCustomQuickSize('');
  }

  async function handleUploadStagedToExisting() {
    if (!editingProductId || stagedImages.length === 0) return;
    setFormError(null);
    setFeedback(null);
    setIsBusy(true);
    try {
      const ordered = [...stagedImages].sort((a, b) =>
        a.id === primaryStagedId ? -1 : b.id === primaryStagedId ? 1 : 0,
      );
      await uploadProductImages(
        editingProductId,
        ordered.map((s) => s.processedFile),
      );
      clearStagedImages();
      setFeedback(`Uploaded ${ordered.length} WebP image(s) to product.`);
      await refreshAll();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'Image upload failed. Use JPG, PNG, or WebP up to 5 MB.',
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function handleProductSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFeedback(null);

    const effectiveCategoryId = categoryId || categories[0]?.id || '';
    const effectiveSubcategoryId =
      subcategoryId ||
      categories.find((c) => c.id === effectiveCategoryId)?.subcategories[0]
        ?.id ||
      '';

    if (
      !name.trim() ||
      !description.trim() ||
      !effectiveCategoryId ||
      !effectiveSubcategoryId
    ) {
      setFormError(
        'Fill in product name, description, category, and subcategory.',
      );
      return;
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setFormError('Enter a valid non-negative price in IDR.');
      return;
    }

    setIsBusy(true);
    try {
      if (editingProductId) {
        await updateProduct(editingProductId, {
          name: name.trim(),
          description: description.trim(),
          categoryId: effectiveCategoryId,
          subcategoryId: effectiveSubcategoryId,
          price: numericPrice,
          status,
        });
        if (stagedImages.length > 0) {
          const ordered = [...stagedImages].sort((a, b) =>
            a.id === primaryStagedId ? -1 : b.id === primaryStagedId ? 1 : 0,
          );
          await uploadProductImages(
            editingProductId,
            ordered.map((s) => s.processedFile),
          );
          clearStagedImages();
        }
        setFeedback('Product changes saved.');
      } else {
        const chosenSizes =
          quickSizes.length > 0 ? quickSizes : ['One Size'];
        const stockEach = Math.max(0, Number(quickStockPerSize || 0));

        // Create product without default placeholder SKU so Quick Variant Chips create clean exact SKUs
        const created = await createProduct({
          name: name.trim(),
          description: description.trim(),
          categoryId: effectiveCategoryId,
          subcategoryId: effectiveSubcategoryId,
          price: numericPrice,
          status,
        });

        // Upload staged WebP images right away (primary image placed first so backend marks it isPrimary)
        if (stagedImages.length > 0) {
          const ordered = [...stagedImages].sort((a, b) =>
            a.id === primaryStagedId ? -1 : b.id === primaryStagedId ? 1 : 0,
          );
          await uploadProductImages(
            created.id,
            ordered.map((s) => s.processedFile),
          );
        }

        // Create all selected quick size/color variants in one pass
        for (const sz of chosenSizes) {
          await createProductVariant(created.id, {
            size: sz,
            color: quickColor.trim() || 'Default',
            stockOnHand: stockEach,
          });
        }

        clearStagedImages();
        startEdit(created);
        setFeedback(
          `Created "${created.name}" with ${chosenSizes.length} variant(s)${
            stagedImages.length > 0
              ? ` and ${stagedImages.length} WebP image(s)`
              : ''
          }.`,
        );
      }
      await refreshAll();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.errors?.[0]?.message || err.message
          : 'Unable to save product.',
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function handleStatusChange(
    productId: string,
    nextStatus: ProductStatus,
  ) {
    setFormError(null);
    try {
      await updateProductStatus(productId, nextStatus);
      await refreshAll();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update status.',
      );
    }
  }

  async function handleDeleteOrArchive(productId: string) {
    setFormError(null);
    setFeedback(null);
    try {
      const result = await deleteOrArchiveProduct(productId);
      setConfirmDeleteId(null);
      if (editingProductId === productId) {
        resetToCreateMode(false);
        setActiveSection('list');
      }
      setFeedback(
        result.archived
          ? 'Product has order history and was archived safely.'
          : 'Product deleted.',
      );
      await refreshAll();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to remove product.',
      );
    }
  }

  async function handleAddVariant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingProductId) return;
    setFormError(null);
    setFeedback(null);
    setIsBusy(true);
    try {
      await createProductVariant(editingProductId, {
        ...(variantSku.trim() ? { sku: variantSku.trim() } : {}),
        ...(variantSize.trim() ? { size: variantSize.trim() } : {}),
        ...(variantColor.trim() ? { color: variantColor.trim() } : {}),
        ...(variantPrice.trim() ? { price: Number(variantPrice) } : {}),
        stockOnHand: Math.max(0, Number(variantStock || 0)),
      });
      setVariantSize('');
      setVariantColor('');
      setVariantSku('');
      setVariantPrice('');
      setVariantStock('10');
      setFeedback('Variant added.');
      await refreshAll();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.errors?.[0]?.message || err.message
          : 'Unable to add variant.',
      );
    } finally {
      setIsBusy(false);
    }
  }

  const existingPrimaryUrl = editingProduct
    ? resolveAssetUrl(
        editingProduct.images.find((i) => i.isPrimary)?.url ??
          editingProduct.images[0]?.url,
      )
    : null;

  const studioPreviewUrl =
    activeStagedImage?.previewUrl ?? existingPrimaryUrl ?? null;

  const visiblePresetSizes = useMemo(() => {
    const base = SIZE_PRESETS[previewKind];
    const extras = quickSizes.filter((sz) => !base.includes(sz));
    return [...base, ...extras];
  }, [previewKind, quickSizes]);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-outline pb-6">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Catalog &amp; Merchandising
          </p>
          <h1 className="mt-1 font-headline text-[32px] font-medium leading-[1.12] text-on-surface md:text-[36px]">
            Product Management
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSection === 'editor' ? (
            <button
              type="button"
              onClick={() => setActiveSection('list')}
              className="inline-flex min-h-11 items-center gap-2 border border-outline bg-surface-container-lowest px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:border-on-surface"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
              Back to Catalog
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => resetToCreateMode(true)}
            className="inline-flex min-h-11 items-center gap-2 bg-primary px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              add
            </span>
            Add New Product
          </button>
        </div>
      </header>

      {/* Dedicated Section Switcher inside /admin/products */}
      <div
        role="tablist"
        aria-label="Product management sections"
        className="flex flex-wrap items-center gap-2 border-b border-outline pb-4"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'list'}
          onClick={() => setActiveSection('list')}
          className={`inline-flex min-h-10 items-center gap-2 border px-4 py-2 text-[12px] font-medium uppercase tracking-[0.08em] transition-colors ${
            activeSection === 'list'
              ? 'border-primary bg-primary text-on-primary'
              : 'border-outline bg-surface-container-lowest text-on-surface-variant hover:border-on-surface hover:text-on-surface'
          }`}
        >
          <span>Catalog Directory</span>
          <span className="tabular-nums opacity-80">({products.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'editor'}
          onClick={() => {
            if (activeSection !== 'editor') {
              setActiveSection('editor');
            }
          }}
          className={`inline-flex min-h-10 items-center gap-2 border px-4 py-2 text-[12px] font-medium uppercase tracking-[0.08em] transition-colors ${
            activeSection === 'editor'
              ? 'border-primary bg-primary text-on-primary'
              : 'border-outline bg-surface-container-lowest text-on-surface-variant hover:border-on-surface hover:text-on-surface'
          }`}
        >
          <span
            className="material-symbols-outlined text-[16px]"
            aria-hidden="true"
          >
            {editingProductId ? 'edit' : 'add_box'}
          </span>
          <span>
            {editingProductId
              ? `Edit Product: ${name || 'Selected'}`
              : 'Add Product Studio'}
          </span>
        </button>
      </div>

      {activeSection === 'list' && feedback ? (
        <div
          role="status"
          className="border border-primary/30 bg-primary-container px-4 py-3 text-[13px] text-on-primary-container"
        >
          {feedback}
        </div>
      ) : null}

      {activeSection === 'list' ? (
        <section
          aria-labelledby="catalog-directory-heading"
          className="border border-outline bg-surface-container-lowest p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-4">
            <div>
              <h2
                id="catalog-directory-heading"
                className="font-headline text-[24px] font-medium text-on-surface"
              >
                Catalog Directory
              </h2>
              <p className="text-[12px] tabular-nums text-on-surface-variant">
                {products.length} product(s) listed
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <label htmlFor="admin-product-search" className="sr-only">
                  Search products
                </label>
                <span
                  className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[17px] text-on-surface-variant"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  id="admin-product-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product or SKU..."
                  className="min-h-11 w-52 border border-outline bg-surface py-2 pl-9 pr-3 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>

              <label htmlFor="admin-status-filter" className="sr-only">
                Filter by status
              </label>
              <select
                id="admin-status-filter"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | ProductStatus)
                }
                className="min-h-11 border border-outline bg-surface px-3 py-2 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            {isLoading ? (
              <p
                role="status"
                className="py-10 text-center text-[14px] text-on-surface-variant"
              >
                Loading product catalog...
              </p>
            ) : error ? (
              <div
                role="alert"
                className="py-8 text-center text-[14px] text-error"
              >
                <p>
                  {error instanceof ApiClientError
                    ? error.message
                    : 'Failed to load products.'}
                </p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="mt-4 min-h-11 border border-on-surface px-5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:bg-secondary hover:text-on-secondary"
                >
                  Retry
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-headline text-[22px] font-medium text-on-surface">
                  No products match this filter
                </p>
                <p className="mt-1 text-[13px] text-on-surface-variant">
                  Adjust your search or use the editor panel to create a
                  product.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-outline bg-surface text-[11px] uppercase tracking-[0.08em] text-on-surface-variant">
                      <th className="px-3 py-3 font-medium">Product</th>
                      <th className="px-3 py-3 font-medium">Price</th>
                      <th className="px-3 py-3 font-medium">Stock</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {products.map((product) => {
                      const thumb = resolveAssetUrl(
                        product.images.find((i) => i.isPrimary)?.url ??
                          product.images[0]?.url,
                      );
                      const isSelected = editingProductId === product.id;

                      return (
                        <tr
                          key={product.id}
                          className={
                            isSelected
                              ? 'bg-surface'
                              : 'transition-colors hover:bg-surface/60'
                          }
                        >
                          <td className="px-3 py-3.5">
                            <div className="flex items-center gap-3.5">
                              <div className="h-14 w-11 shrink-0 overflow-hidden border border-outline bg-surface-container-low">
                                {thumb ? (
                                  <img
                                    src={thumb}
                                    alt=""
                                    width={44}
                                    height={56}
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-[10px] uppercase text-on-surface-variant">
                                    No Img
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-headline text-[19px] font-medium leading-snug text-on-surface">
                                  {product.name}
                                </p>
                                <p className="mt-0.5 text-[11px] uppercase tracking-[0.04em] text-on-surface-variant">
                                  {product.category.name} /{' '}
                                  {product.subcategory.name} ·{' '}
                                  {product.variants.length} variant(s)
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3.5 font-medium tabular-nums text-on-surface">
                            {formatIDR(product.price)}
                          </td>
                          <td className="px-3 py-3.5 tabular-nums text-on-surface">
                            {product.totalAvailableStock}
                          </td>
                          <td className="px-3 py-3.5">
                            <select
                              aria-label={`Status for ${product.name}`}
                              value={product.status}
                              onChange={(e) =>
                                void handleStatusChange(
                                  product.id,
                                  e.target.value as ProductStatus,
                                )
                              }
                              className="min-h-10 border border-outline bg-surface-container-lowest px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                            >
                              <option value="DRAFT">DRAFT</option>
                              <option value="ACTIVE">ACTIVE</option>
                              <option value="ARCHIVED">ARCHIVED</option>
                            </select>
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEdit(product)}
                                className={`min-h-10 border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] transition-colors ${
                                  isSelected
                                    ? 'border-primary bg-primary text-on-primary'
                                    : 'border-on-surface text-on-surface hover:bg-secondary hover:text-on-secondary'
                                }`}
                              >
                                {isSelected ? 'Editing' : 'Edit'}
                              </button>
                              {confirmDeleteId === product.id ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleDeleteOrArchive(product.id)
                                    }
                                    className="min-h-10 bg-error px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-error"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="min-h-10 border border-outline px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-on-surface"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(product.id)}
                                  className="min-h-10 border border-error px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-error transition-colors hover:bg-error hover:text-on-error"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="product-editor-heading"
          className="flex flex-col gap-6 border border-outline bg-surface-container-lowest p-6 md:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline pb-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
                Product Studio Editor
              </p>
              <h2
                id="product-editor-heading"
                className="mt-1 font-headline text-[28px] font-medium text-on-surface"
              >
                {editingProductId ? `Edit Product: ${name}` : 'Create New Product'}
              </h2>
              <p className="mt-1 text-[13px] text-on-surface-variant">
                Upload photos on the left to preview them live in 3D &amp; remove
                backgrounds, then complete product details and sizes on the right.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('list')}
              className="inline-flex min-h-10 items-center gap-1.5 border border-outline bg-surface px-4 py-2 text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:border-on-surface"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
              Back to List
            </button>
          </div>

          {feedback ? (
            <div
              role="status"
              className="border border-primary/30 bg-primary-container px-4 py-3 text-[13px] text-on-primary-container"
            >
              {feedback}
            </div>
          ) : null}

          {formError ? (
            <div
              role="alert"
              className="border border-error bg-surface px-4 py-3 text-[13px] text-error"
            >
              {formError}
            </div>
          ) : null}

          <form
            onSubmit={(e) => void handleProductSubmit(e)}
            className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
            noValidate
          >
            {/* LEFT STUDIO COLUMN: Upload Images First + Large Live 3D Contextual Preview */}
            <div className="space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface">
                  1. Upload Product Images ({stagedImages.length} staged)
                </span>
                {stagedImages.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearStagedImages}
                    className="text-[11px] font-medium text-error hover:underline"
                  >
                    Clear staged
                  </button>
                ) : null}
              </div>

              <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-outline bg-surface px-4 py-4 text-center transition-colors hover:border-primary">
                <span
                  className="material-symbols-outlined text-[24px] text-primary"
                  aria-hidden="true"
                >
                  upload_file
                </span>
                <span className="text-[12px] font-medium text-on-surface">
                  {stagedImages.length > 0
                    ? 'Add more angles (JPG, PNG, WebP)'
                    : 'Drop or click to upload product photo(s)'}
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  Auto-converted to .webp · Up to 10 images (max 5 MB each)
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleStageFiles(e)}
                  className="sr-only"
                />
              </label>

              <AdminImageStudioPreview
                imageUrl={studioPreviewUrl}
                kind={previewKind}
                label={name || 'Product preview'}
                accessoryHint={
                  previewKind === 'accessories'
                    ? detectAccessoryGroupLabel(name)
                    : undefined
                }
                cutoutMode={activeStagedImage?.mode ?? 'original'}
                isProcessing={isProcessingImage}
                aiProgress={aiProgress}
                canRunCutout={Boolean(activeStagedImage)}
                onSelectCutoutMode={(nextMode) =>
                  void handleSwitchStagedCutout(nextMode)
                }
              />

              {stagedImages.length > 0 ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-2">
                    {stagedImages.map((img) => {
                      const isSelected = img.id === activeStagedImage?.id;
                      const isPrimary = img.id === primaryStagedId;
                      return (
                        <div
                          key={img.id}
                          className={`relative border bg-surface p-1 ${
                            isSelected ? 'border-primary' : 'border-outline'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedStagedId(img.id)}
                            className="block aspect-square w-full overflow-hidden bg-[linear-gradient(45deg,#eceef2_25%,transparent_25%),linear-gradient(-45deg,#eceef2_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#eceef2_75%),linear-gradient(-45deg,transparent_75%,#eceef2_75%)] bg-[length:12px_12px] bg-[position:0_0,0_6px,6px_-6px,-6px_0]"
                          >
                            <img
                              src={img.previewUrl}
                              alt=""
                              width={160}
                              height={160}
                              className="h-full w-full object-contain"
                            />
                          </button>
                          <div className="mt-1 flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => setPrimaryStagedId(img.id)}
                              className={`text-[9px] font-semibold uppercase tracking-[0.05em] ${
                                isPrimary
                                  ? 'text-primary'
                                  : 'text-on-surface-variant hover:text-on-surface'
                              }`}
                            >
                              {isPrimary ? 'Primary' : 'Set Main'}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeStagedImage(img.id)}
                              aria-label="Remove staged image"
                              className="text-[11px] font-semibold text-error hover:opacity-75"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {editingProductId ? (
                    <button
                      type="button"
                      disabled={isBusy || isProcessingImage}
                      onClick={() => void handleUploadStagedToExisting()}
                      className="min-h-10 w-full border border-primary bg-primary-container px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-on-primary-container transition-colors hover:bg-primary hover:text-on-primary disabled:opacity-50"
                    >
                      Upload {stagedImages.length} Staged Image(s) Now
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* RIGHT STUDIO COLUMN: Category, Product Details, Quick Variant Chips & Submit */}
            <div className="space-y-5 lg:col-span-7">
              <div className="space-y-3.5">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface">
                2. Product Details
              </span>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="prod-category"
                    className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                  >
                    Category
                  </label>
                  <select
                    id="prod-category"
                    value={categoryId || selectedCategory?.id || ''}
                    onChange={(e) => {
                      const nextCatId = e.target.value;
                      setCategoryId(nextCatId);
                      const nextCat = categories.find(
                        (c) => c.id === nextCatId,
                      );
                      const nextSub = nextCat?.subcategories[0];
                      setSubcategoryId(nextSub?.id ?? '');
                      if (!editingProductId) {
                        applySubcategoryDefaults(nextSub?.slug);
                      }
                    }}
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="prod-subcategory"
                    className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                  >
                    Subcategory
                  </label>
                  <select
                    id="prod-subcategory"
                    value={subcategoryId || subcategories[0]?.id || ''}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSubcategoryId(nextId);
                      const nextSub = subcategories.find(
                        (s) => s.id === nextId,
                      );
                      if (!editingProductId) {
                        applySubcategoryDefaults(nextSub?.slug);
                      }
                    }}
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  >
                    {subcategories.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="prod-name"
                  className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                >
                  Product Name
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Heavyweight Wool Coat"
                  className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="prod-price"
                    className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                  >
                    Base Price (IDR)
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min={0}
                    step={1000}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="750000"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] tabular-nums text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="prod-status"
                    className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                  >
                    Status
                  </label>
                  <select
                    id="prod-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as ProductStatus)
                    }
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  >
                    <option value="ACTIVE">ACTIVE (Live in Store)</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="prod-description"
                  className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                >
                  Description
                </label>
                <textarea
                  id="prod-description"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Fabric weight, fit silhouette, and garment details"
                  className="border border-outline bg-surface-container-lowest px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>
            </div>

            {/* STEP 3: Quick Variant Chips (Create Mode: 1-click multi-size setup) */}
            {!editingProductId ? (
              <div className="space-y-3 border-t border-outline pt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface">
                    3. Quick Sizes &amp; Stock
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    {quickSizes.length} size(s) selected
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {visiblePresetSizes.map((sz) => {
                    const active = quickSizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => toggleQuickSize(sz)}
                        className={`min-h-9 min-w-11 border px-3 py-1 text-[12px] font-medium transition-colors ${
                          active
                            ? 'border-primary bg-primary text-on-primary'
                            : 'border-outline bg-surface text-on-surface hover:border-on-surface'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customQuickSize}
                    onChange={(e) => setCustomQuickSize(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomQuickSize();
                      }
                    }}
                    placeholder="Add custom size (e.g. XL, XXL, 44)"
                    aria-label="Custom size"
                    className="min-h-10 flex-1 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[12px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomQuickSize}
                    className="min-h-10 border border-outline bg-surface px-3.5 text-[11px] font-medium uppercase tracking-[0.06em] text-on-surface transition-colors hover:border-primary hover:text-primary"
                  >
                    + Add Size
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="prod-quick-color"
                      className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                    >
                      Color
                    </label>
                    <input
                      id="prod-quick-color"
                      type="text"
                      value={quickColor}
                      onChange={(e) => setQuickColor(e.target.value)}
                      placeholder="e.g. Black, Ivory, Navy"
                      className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="prod-quick-stock"
                      className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                    >
                      Stock per Size
                    </label>
                    <input
                      id="prod-quick-stock"
                      type="number"
                      min={0}
                      value={quickStockPerSize}
                      onChange={(e) => setQuickStockPerSize(e.target.value)}
                      className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[13px] tabular-nums text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                    />
                  </div>
                </div>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isBusy || isProcessingImage}
              className="inline-flex min-h-12 w-full items-center justify-center bg-primary px-6 py-3 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-60"
            >
              {isBusy
                ? 'Saving...'
                : editingProductId
                  ? 'Save Product Changes'
                  : 'Create Product & Publish'}
            </button>
            </div>
          </form>

          {/* Existing Images & Variant Manager in Edit Mode */}
          {editingProduct ? (
            <div className="grid grid-cols-1 gap-8 border-t border-outline pt-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-headline text-[21px] font-medium text-on-surface">
                    Saved Product Images
                  </h3>
                  <span className="text-[11px] font-medium uppercase tracking-[0.08em] tabular-nums text-on-surface-variant">
                    {editingProduct.images.length} file(s)
                  </span>
                </div>

                {editingProduct.images.length === 0 ? (
                  <p className="mt-3 text-[13px] text-on-surface-variant">
                    No images uploaded yet. Use the upload dropzone above to add
                    images.
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {editingProduct.images.map((image) => {
                      const imgUrl = resolveAssetUrl(image.url);
                      return (
                        <div
                          key={image.id}
                          className={`border bg-surface p-2 ${
                            image.isPrimary
                              ? 'border-primary'
                              : 'border-outline'
                          }`}
                        >
                          <div className="relative aspect-[3/4] overflow-hidden bg-surface-container-low">
                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                alt=""
                                width={160}
                                height={213}
                                className="h-full w-full object-contain"
                              />
                            ) : null}
                            {image.isPrimary ? (
                              <span className="absolute left-1.5 top-1.5 bg-primary px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.08em] text-on-primary">
                                Primary
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-2 flex flex-col gap-1.5">
                            {!image.isPrimary ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await setPrimaryProductImage(
                                    editingProduct.id,
                                    image.id,
                                  );
                                  await refreshAll();
                                }}
                                className="min-h-9 border border-outline bg-surface-container-lowest text-[10px] font-medium uppercase tracking-[0.06em] text-on-surface transition-colors hover:border-primary hover:text-primary"
                              >
                                Set Primary
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteProductImage(
                                  editingProduct.id,
                                  image.id,
                                );
                                await refreshAll();
                              }}
                              className="min-h-9 border border-error/40 text-[10px] font-medium uppercase tracking-[0.06em] text-error transition-colors hover:bg-error hover:text-on-error"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-headline text-[21px] font-medium text-on-surface">
                    Variants &amp; Stock
                  </h3>
                  <span className="text-[11px] font-medium uppercase tracking-[0.08em] tabular-nums text-on-surface-variant">
                    {editingProduct.variants.length} SKU(s)
                  </span>
                </div>

                <ul className="mt-3 divide-y divide-outline border border-outline text-[13px]">
                  {editingProduct.variants.map((variant) => (
                    <li
                      key={variant.id}
                      className="flex items-center justify-between gap-2 bg-surface px-3.5 py-3"
                    >
                      <div>
                        <p className="font-medium text-on-surface">
                          {variant.color || 'Default'} /{' '}
                          {variant.size || 'One Size'}
                        </p>
                        <p className="mt-0.5 text-[11px] tabular-nums text-on-surface-variant">
                          {variant.sku} · {formatIDR(variant.price)} · Avail:{' '}
                          {variant.availableStock}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteProductVariant(
                            editingProduct.id,
                            variant.id,
                          );
                          await refreshAll();
                        }}
                        className="min-h-10 border border-error/50 px-3 text-[11px] font-medium uppercase tracking-[0.06em] text-error transition-colors hover:bg-error hover:text-on-error"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>

                <form
                  onSubmit={(e) => void handleAddVariant(e)}
                  className="mt-4 grid grid-cols-2 gap-2.5"
                >
                  <input
                    type="text"
                    value={variantColor}
                    onChange={(e) => setVariantColor(e.target.value)}
                    placeholder="Color (e.g. Ivory)"
                    aria-label="Variant color"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  />
                  <input
                    type="text"
                    value={variantSize}
                    onChange={(e) => setVariantSize(e.target.value)}
                    placeholder="Size (e.g. M)"
                    aria-label="Variant size"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  />
                  <input
                    type="text"
                    value={variantSku}
                    onChange={(e) => setVariantSku(e.target.value)}
                    placeholder="SKU (optional)"
                    aria-label="Variant SKU"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  />
                  <input
                    type="number"
                    min={0}
                    value={variantStock}
                    onChange={(e) => setVariantStock(e.target.value)}
                    placeholder="Stock"
                    aria-label="Variant initial stock"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] tabular-nums text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  />
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={variantPrice}
                    onChange={(e) => setVariantPrice(e.target.value)}
                    placeholder="Price override in IDR (optional)"
                    aria-label="Variant price override"
                    className="col-span-2 min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] tabular-nums text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  />
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="col-span-2 min-h-11 border border-on-surface text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:bg-secondary hover:text-on-secondary disabled:opacity-60"
                  >
                    Add Variant
                  </button>
                </form>
              </div>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
