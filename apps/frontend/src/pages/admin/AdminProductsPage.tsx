import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import { resolveAssetUrl } from '@/utils/media';

export function AdminProductsPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProductStatus>('ALL');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [status, setStatus] = useState<ProductStatus>('DRAFT');
  const [initialSku, setInitialSku] = useState('');
  const [initialStock, setInitialStock] = useState('10');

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
        limit: 50,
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
  const selectedCategory = categories.find((c) => c.id === categoryId) ?? categories[0];
  const subcategories = selectedCategory?.subcategories ?? [];

  function resetToCreateMode() {
    setEditingProductId(null);
    setName('');
    setDescription('');
    setCategoryId(categories[0]?.id ?? '');
    setSubcategoryId(categories[0]?.subcategories[0]?.id ?? '');
    setPrice('');
    setStatus('DRAFT');
    setInitialSku('');
    setInitialStock('10');
    setFormError(null);
    setFeedback(null);
  }

  function startEdit(product: ProductItem) {
    setEditingProductId(product.id);
    setName(product.name);
    setDescription(product.description);
    setCategoryId(product.category.id);
    setSubcategoryId(product.subcategory.id);
    setPrice(String(product.basePrice));
    setStatus(product.status);
    setFormError(null);
    setFeedback(null);
  }

  async function refreshAll() {
    await queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    await queryClient.invalidateQueries({ queryKey: ['public-products'] });
    if (editingProductId) {
      await refetchEditing();
    }
  }

  async function handleProductSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFeedback(null);

    const effectiveCategoryId = categoryId || categories[0]?.id || '';
    const effectiveSubcategoryId =
      subcategoryId ||
      categories.find((c) => c.id === effectiveCategoryId)?.subcategories[0]?.id ||
      '';

    if (!name.trim() || !description.trim() || !effectiveCategoryId || !effectiveSubcategoryId) {
      setFormError('Fill in product name, description, category, and subcategory.');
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
        setFeedback('Product changes saved.');
      } else {
        const created = await createProduct({
          name: name.trim(),
          description: description.trim(),
          categoryId: effectiveCategoryId,
          subcategoryId: effectiveSubcategoryId,
          price: numericPrice,
          status,
          ...(initialSku.trim() ? { sku: initialSku.trim() } : {}),
          ...(initialStock.trim() ? { initialStock: Number(initialStock) } : {}),
        });
        startEdit(created);
        setFeedback('Product created. You can now upload images and add variants below.');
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

  async function handleStatusChange(productId: string, nextStatus: ProductStatus) {
    setFormError(null);
    try {
      await updateProductStatus(productId, nextStatus);
      await refreshAll();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Unable to update status.',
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
        resetToCreateMode();
      }
      setFeedback(
        result.archived
          ? 'Product has order history and was archived safely.'
          : 'Product deleted.',
      );
      await refreshAll();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Unable to remove product.',
      );
    }
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    if (!editingProductId || !event.target.files?.length) return;
    setFormError(null);
    setFeedback(null);
    setIsBusy(true);
    try {
      const files = Array.from(event.target.files);
      await uploadProductImages(editingProductId, files);
      setFeedback(`Uploaded ${files.length} image(s).`);
      await refreshAll();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'Image upload failed. Use JPG, PNG, or WebP up to 5 MB.',
      );
    } finally {
      event.target.value = '';
      setIsBusy(false);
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

        <button
          type="button"
          onClick={resetToCreateMode}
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
      </header>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12 xl:items-start">
        <section
          aria-labelledby="catalog-directory-heading"
          className="border border-outline bg-surface-container-lowest p-6 xl:col-span-7"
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
                  className="min-h-11 w-52 border border-outline bg-surface py-2 pl-9 pr-3 text-[13px] text-on-surface focus:border-primary focus:outline-none"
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
                className="min-h-11 border border-outline bg-surface px-3 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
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
              <p role="status" className="py-10 text-center text-[14px] text-on-surface-variant">
                Loading product catalog...
              </p>
            ) : error ? (
              <div role="alert" className="py-8 text-center text-[14px] text-error">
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
                  Adjust your search or use the editor panel to create a product.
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
                      <th className="px-3 py-3 text-right font-medium">Actions</th>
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
                                    className="h-full w-full object-cover"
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
                                  {product.category.name} / {product.subcategory.name} ·{' '}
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
                              className="min-h-10 border border-outline bg-surface-container-lowest px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-on-surface focus:border-primary focus:outline-none"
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

        <section
          aria-labelledby="product-editor-heading"
          className="flex flex-col gap-6 border border-outline bg-surface-container-lowest p-6 xl:sticky xl:top-6 xl:col-span-5"
        >
          <div className="border-b border-outline pb-4">
            <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
              Product Editor
            </p>
            <h2
              id="product-editor-heading"
              className="mt-1 font-headline text-[26px] font-medium text-on-surface"
            >
              {editingProductId ? 'Edit Product' : 'Create New Product'}
            </h2>
            <p className="mt-1 text-[13px] text-on-surface-variant">
              Categories are seeded and read-only. Base price is stored in IDR.
            </p>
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
            className="flex flex-col gap-4"
            noValidate
          >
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
                className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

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
                    const nextCat = categories.find((c) => c.id === nextCatId);
                    setSubcategoryId(nextCat?.subcategories[0]?.id ?? '');
                  }}
                  className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus:outline-none"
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
                  onChange={(e) => setSubcategoryId(e.target.value)}
                  className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                >
                  {subcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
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
                  placeholder="350000"
                  className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] tabular-nums text-on-surface focus:border-primary focus:outline-none"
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
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="ACTIVE">ACTIVE</option>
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
                className="border border-outline bg-surface-container-lowest px-3.5 py-2.5 text-[14px] text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            {!editingProductId ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="prod-init-sku"
                    className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                  >
                    Default SKU (Optional)
                  </label>
                  <input
                    id="prod-init-sku"
                    type="text"
                    value={initialSku}
                    onChange={(e) => setInitialSku(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[13px] text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="prod-init-stock"
                    className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                  >
                    Initial Stock
                  </label>
                  <input
                    id="prod-init-stock"
                    type="number"
                    min={0}
                    value={initialStock}
                    onChange={(e) => setInitialStock(e.target.value)}
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[13px] tabular-nums text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex min-h-11 w-full items-center justify-center bg-primary px-6 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-60"
            >
              {isBusy
                ? 'Saving...'
                : editingProductId
                  ? 'Save Product Changes'
                  : 'Create Product'}
            </button>
          </form>

          {editingProduct ? (
            <>
              <div className="border-t border-outline pt-6">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-headline text-[21px] font-medium text-on-surface">
                    Multi-Angle Product Images
                  </h3>
                  <span className="text-[11px] font-medium uppercase tracking-[0.08em] tabular-nums text-on-surface-variant">
                    {editingProduct.images.length} file(s)
                  </span>
                </div>

                <label className="mt-3 flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 border border-dashed border-outline bg-surface px-4 py-5 text-center transition-colors hover:border-primary">
                  <span
                    className="material-symbols-outlined text-[24px] text-primary"
                    aria-hidden="true"
                  >
                    upload_file
                  </span>
                  <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface">
                    Upload JPG, PNG, or WebP
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    Select one or multiple garment angles (max 5 MB each)
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleImageUpload(e)}
                    className="sr-only"
                  />
                </label>

                {editingProduct.images.length === 0 ? (
                  <p className="mt-3 text-[13px] text-on-surface-variant">
                    No images uploaded yet.
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {editingProduct.images.map((image) => {
                      const imgUrl = resolveAssetUrl(image.url);
                      return (
                        <div
                          key={image.id}
                          className={`border bg-surface p-2 ${
                            image.isPrimary ? 'border-primary' : 'border-outline'
                          }`}
                        >
                          <div className="relative aspect-[3/4] overflow-hidden bg-surface-container-low">
                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                alt=""
                                width={160}
                                height={213}
                                className="h-full w-full object-cover"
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

              <div className="border-t border-outline pt-6">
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
                          {variant.color || 'Default'} / {variant.size || 'One Size'}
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
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] text-on-surface focus:border-primary focus:outline-none"
                  />
                  <input
                    type="text"
                    value={variantSize}
                    onChange={(e) => setVariantSize(e.target.value)}
                    placeholder="Size (e.g. M)"
                    aria-label="Variant size"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] text-on-surface focus:border-primary focus:outline-none"
                  />
                  <input
                    type="text"
                    value={variantSku}
                    onChange={(e) => setVariantSku(e.target.value)}
                    placeholder="SKU (optional)"
                    aria-label="Variant SKU"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] text-on-surface focus:border-primary focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={variantStock}
                    onChange={(e) => setVariantStock(e.target.value)}
                    placeholder="Stock"
                    aria-label="Variant initial stock"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] tabular-nums text-on-surface focus:border-primary focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={variantPrice}
                    onChange={(e) => setVariantPrice(e.target.value)}
                    placeholder="Price override in IDR (optional)"
                    aria-label="Variant price override"
                    className="col-span-2 min-h-11 border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] tabular-nums text-on-surface focus:border-primary focus:outline-none"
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
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
