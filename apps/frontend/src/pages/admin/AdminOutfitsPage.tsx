import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminImageStudioPreview } from '@/features/admin/components/AdminImageStudioPreview';
import { ApiClientError } from '@/services/api-client';
import {
  createOutfit,
  deleteOutfit,
  fetchAdminOutfits,
  updateOutfit,
  uploadOutfitCoverImage,
} from '@/services/outfits.service';
import {
  fetchAdminProducts,
  fetchCategories,
} from '@/services/products.service';
import type { GenderTag, OutfitDetail } from '@/types/admin-analytics.types';
import type { ProductStatus } from '@/types/product.types';
import { formatIDR } from '@/utils/currency';
import {
  convertImageToWebp,
  removeBackgroundWithAI,
  removeSolidBackgroundInstant,
  type CutoutMode,
} from '@/utils/image-cutout';
import { resolveAssetUrl } from '@/utils/media';

const MAX_OUTFIT_PRODUCTS = 8;

type SubcategoryFilter = 'all' | 'tops' | 'bottoms' | 'shoes' | 'accessories';

export function AdminOutfitsPage() {
  const queryClient = useQueryClient();

  const categoriesQuery = useQuery({
    queryKey: ['categories-tree'],
    queryFn: fetchCategories,
  });

  const outfitsQuery = useQuery({
    queryKey: ['admin-outfits'],
    queryFn: () => fetchAdminOutfits(),
  });

  const productsQuery = useQuery({
    queryKey: ['admin-products-for-outfits'],
    queryFn: () => fetchAdminProducts({ page: 1, limit: 100 }),
  });

  const [activeSection, setActiveSection] = useState<'list' | 'editor'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [existingCoverUrl, setExistingCoverUrl] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [genderTag, setGenderTag] = useState<GenderTag>('WOMEN');
  const [status, setStatus] = useState<ProductStatus>('ACTIVE');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  // Upload-first cover image state with hybrid cutout processing
  const [rawCoverFile, setRawCoverFile] = useState<File | null>(null);
  const [processedCoverFile, setProcessedCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [cutoutMode, setCutoutMode] = useState<CutoutMode>('instant');
  const [isProcessingCover, setIsProcessingCover] = useState(false);
  const [aiProgress, setAiProgress] = useState<number | null>(null);

  // Product picker search & filter state
  const [productSearch, setProductSearch] = useState('');
  const [productSubFilter, setProductSubFilter] =
    useState<SubcategoryFilter>('all');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const categories = categoriesQuery.data ?? [];
  const outfits = outfitsQuery.data ?? [];
  const catalogProducts = useMemo(
    () => productsQuery.data?.data ?? [],
    [productsQuery.data?.data],
  );

  useEffect(() => {
    return () => {
      if (coverPreviewUrl && coverPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
    };
  }, [coverPreviewUrl]);

  const filteredCatalogProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    return catalogProducts.filter((product) => {
      if (
        productSubFilter !== 'all' &&
        product.subcategory.slug.toLowerCase() !== productSubFilter
      ) {
        return false;
      }
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.category.name.toLowerCase().includes(query) ||
        product.subcategory.name.toLowerCase().includes(query)
      );
    });
  }, [catalogProducts, productSearch, productSubFilter]);

  const selectedProducts = useMemo(
    () =>
      selectedProductIds
        .map((id) => catalogProducts.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [selectedProductIds, catalogProducts],
  );

  const selectedCombinedTotal = useMemo(
    () => selectedProducts.reduce((sum, item) => sum + item.price, 0),
    [selectedProducts],
  );

  function clearStagedCover() {
    if (coverPreviewUrl && coverPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(coverPreviewUrl);
    }
    setRawCoverFile(null);
    setProcessedCoverFile(null);
    setCoverPreviewUrl(null);
    setCutoutMode('instant');
    setAiProgress(null);
  }

  function resetEditor(openEditor = false) {
    setEditingId(null);
    setExistingCoverUrl(null);
    setName('');
    setDescription('');
    setGenderTag('WOMEN');
    setStatus('ACTIVE');
    setSelectedProductIds([]);
    clearStagedCover();
    setFormError(null);
    if (openEditor) {
      setActiveSection('editor');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function startEditing(outfit: OutfitDetail) {
    setEditingId(outfit.id);
    setExistingCoverUrl(resolveAssetUrl(outfit.coverImageUrl));
    setName(outfit.name);
    setDescription(outfit.description ?? '');
    setGenderTag(outfit.genderTag);
    setStatus(outfit.status);
    setSelectedProductIds(outfit.products.map((p) => p.id));
    clearStagedCover();
    setFormError(null);
    setFeedback(null);
    setActiveSection('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function processCover(file: File, mode: CutoutMode) {
    setIsProcessingCover(true);
    setFormError(null);
    setAiProgress(mode === 'ai' ? 5 : null);
    try {
      const result =
        mode === 'ai'
          ? await removeBackgroundWithAI(file, (pct) => setAiProgress(pct))
          : mode === 'instant'
            ? await removeSolidBackgroundInstant(file)
            : await convertImageToWebp(file);

      if (coverPreviewUrl && coverPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      setProcessedCoverFile(result.file);
      setCoverPreviewUrl(result.previewUrl);
      setCutoutMode(mode);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to process cover image. Try Original or Instant Cutout.',
      );
    } finally {
      setIsProcessingCover(false);
      setAiProgress(null);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;
    setRawCoverFile(file);
    // Outfits on Try the Look look best with transparent cutout right away
    await processCover(file, 'instant');
  }

  function toggleProductSelection(productId: string) {
    setFormError(null);
    setSelectedProductIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= MAX_OUTFIT_PRODUCTS) {
        setFormError(
          `An outfit can contain a maximum of ${MAX_OUTFIT_PRODUCTS} products.`,
        );
        return prev;
      }
      return [...prev, productId];
    });
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      let saved: OutfitDetail;
      if (editingId) {
        saved = await updateOutfit(editingId, {
          name: name.trim(),
          description: description.trim() || undefined,
          genderTag,
          status,
          productIds: selectedProductIds,
        });
      } else {
        saved = await createOutfit({
          name: name.trim(),
          description: description.trim() || undefined,
          genderTag,
          status,
          productIds: selectedProductIds,
        });
      }

      const fileToUpload = processedCoverFile ?? rawCoverFile;
      if (fileToUpload) {
        saved = await uploadOutfitCoverImage(saved.id, fileToUpload);
      }
      return saved;
    },
    onSuccess: (saved) => {
      setFeedback(
        editingId
          ? `Outfit "${saved.name}" updated.`
          : `Outfit "${saved.name}" created.`,
      );
      resetEditor(false);
      setActiveSection('list');
      void queryClient.invalidateQueries({ queryKey: ['admin-outfits'] });
      void queryClient.invalidateQueries({ queryKey: ['public-outfits'] });
    },
    onError: (error) => {
      setFeedback(null);
      setFormError(
        error instanceof ApiClientError
          ? error.errors?.[0]?.message || error.message
          : 'Unable to save outfit.',
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOutfit,
    onSuccess: () => {
      setConfirmDeleteId(null);
      setFeedback('Outfit deleted.');
      if (editingId === confirmDeleteId) {
        resetEditor();
      }
      void queryClient.invalidateQueries({ queryKey: ['admin-outfits'] });
      void queryClient.invalidateQueries({ queryKey: ['public-outfits'] });
    },
    onError: (error) => {
      setFormError(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to delete outfit.',
      );
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFeedback(null);

    if (name.trim().length < 2) {
      setFormError('Outfit name must be at least 2 characters.');
      return;
    }
    if (
      selectedProductIds.length < 1 ||
      selectedProductIds.length > MAX_OUTFIT_PRODUCTS
    ) {
      setFormError(
        `Select between 1 and ${MAX_OUTFIT_PRODUCTS} catalog products for this outfit.`,
      );
      return;
    }

    saveMutation.mutate();
  }

  const activePreviewUrl = coverPreviewUrl ?? existingCoverUrl;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-outline pb-6">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Editorial Curation
          </p>
          <h1 className="mt-1 font-headline text-[32px] font-medium leading-[1.12] text-on-surface md:text-[36px]">
            Categories &amp; Outfit Collections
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
              Back to Looks
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => resetEditor(true)}
            className="inline-flex min-h-11 items-center gap-2 bg-primary px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              add
            </span>
            Add New Outfit
          </button>
        </div>
      </header>

      {/* Dedicated Section Switcher inside /admin/outfits */}
      <div
        role="tablist"
        aria-label="Outfit management sections"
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
          <span>Curated Looks</span>
          <span className="tabular-nums opacity-80">({outfits.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'editor'}
          onClick={() => setActiveSection('editor')}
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
            {editingId ? 'edit' : 'add_photo_alternate'}
          </span>
          <span>
            {editingId
              ? `Edit Outfit: ${name || 'Selected'}`
              : 'Add Outfit Studio'}
          </span>
        </button>
      </div>

      {activeSection === 'list' && feedback ? (
        <p
          role="status"
          className="border border-primary/30 bg-primary-container px-4 py-3 text-[13px] text-on-primary-container"
        >
          {feedback}
        </p>
      ) : null}

      {activeSection === 'list' ? (
        <>
          <section
            aria-labelledby="seeded-categories-heading"
            className="border border-outline bg-surface-container-lowest p-6"
          >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-outline pb-4">
          <h2
            id="seeded-categories-heading"
            className="font-headline text-[24px] font-medium text-on-surface"
          >
            Seeded Category Structure
          </h2>
          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
            Read-only reference managed via database seed
          </span>
        </div>

        {categoriesQuery.isLoading ? (
          <p role="status" className="mt-4 text-[13px] text-on-surface-variant">
            Loading category tree...
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {categories.map((category) => (
              <div
                key={category.id}
                className="border border-outline bg-surface p-4"
              >
                <p className="font-headline text-[21px] font-medium text-on-surface">
                  {category.name}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {category.subcategories.map((sub) => (
                    <span
                      key={sub.id}
                      className="border border-outline bg-surface-container-lowest px-3 py-1 text-[12px] text-on-surface"
                    >
                      {sub.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section
        aria-label="Outfit collections list"
        className="space-y-4"
      >
          <div className="flex items-baseline justify-between border-b border-outline pb-3">
            <h2 className="font-headline text-[24px] font-medium text-on-surface">
              Curated Looks
            </h2>
            <span className="text-[12px] tabular-nums text-on-surface-variant">
              {outfits.length} collection(s)
            </span>
          </div>

          {outfitsQuery.isLoading ? (
            <p role="status" className="py-8 text-[14px] text-on-surface-variant">
              Loading outfits...
            </p>
          ) : outfits.length === 0 ? (
            <div className="border border-outline bg-surface-container-lowest p-12 text-center">
              <p className="font-headline text-[22px] font-medium text-on-surface">
                No outfit collections yet
              </p>
              <p className="mt-1 text-[13px] text-on-surface-variant">
                Use the editor panel to combine up to {MAX_OUTFIT_PRODUCTS}{' '}
                garments into a Try the Look set.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {outfits.map((outfit) => {
                const coverUrl = resolveAssetUrl(outfit.coverImageUrl);
                const isSelected = editingId === outfit.id;
                return (
                  <article
                    key={outfit.id}
                    className={`flex flex-col gap-5 border bg-surface-container-lowest p-5 sm:flex-row ${
                      isSelected ? 'border-primary' : 'border-outline'
                    }`}
                  >
                    <div className="h-44 w-32 shrink-0 overflow-hidden border border-outline bg-surface">
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={outfit.name}
                          width={128}
                          height={176}
                          className="h-full w-full object-contain object-bottom p-1"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] uppercase tracking-[0.08em] text-on-surface-variant">
                          No Cover
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-headline text-[23px] font-medium leading-snug text-on-surface">
                            {outfit.name}
                          </h3>
                          <span className="border border-outline bg-surface px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-on-surface">
                            {outfit.genderTag}
                          </span>
                          <span className="bg-primary-container px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-on-primary-container">
                            {outfit.status}
                          </span>
                        </div>
                        {outfit.description ? (
                          <p className="mt-1.5 text-[13px] leading-relaxed text-on-surface-variant">
                            {outfit.description}
                          </p>
                        ) : null}
                        <p className="mt-2.5 text-[12px] text-on-surface-variant">
                          {outfit.products.length} item(s):{' '}
                          {outfit.products.map((p) => p.name).join(', ')}
                        </p>
                        <p className="mt-1.5 text-[14px] font-medium tabular-nums text-on-surface">
                          Combined Total: {formatIDR(outfit.totalPrice)}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEditing(outfit)}
                          className={`min-h-10 border px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] transition-colors ${
                            isSelected
                              ? 'border-primary bg-primary text-on-primary'
                              : 'border-on-surface text-on-surface hover:bg-secondary hover:text-on-secondary'
                          }`}
                        >
                          {isSelected ? 'Editing' : 'Edit'}
                        </button>

                        {confirmDeleteId === outfit.id ? (
                          <>
                            <button
                              type="button"
                              disabled={deleteMutation.isPending}
                              onClick={() => deleteMutation.mutate(outfit.id)}
                              className="min-h-10 bg-error px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-error"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-10 border border-outline px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(outfit.id)}
                            className="min-h-10 border border-error px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-error transition-colors hover:bg-error hover:text-on-error"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
        </>
      ) : (
        <section
          aria-label="Outfit studio editor"
          className="border border-outline bg-surface-container-lowest p-6 md:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline pb-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
                Lookbook Studio Editor
              </p>
              <h2 className="mt-1 font-headline text-[28px] font-medium text-on-surface">
                {editingId
                  ? `Edit Outfit: ${name}`
                  : 'Add Outfit Collection'}
              </h2>
              <p className="mt-1 text-[13px] text-on-surface-variant">
                Upload the model photo on the left with Instant or AI cutout,
                then set look details and link up to {MAX_OUTFIT_PRODUCTS}{' '}
                garments on the right.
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

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            {feedback ? (
              <p
                role="status"
                className="border border-primary/30 bg-primary-container px-4 py-3 text-[13px] text-on-primary-container"
              >
                {feedback}
              </p>
            ) : null}
            {formError ? (
              <p
                role="alert"
                className="border border-error bg-surface px-4 py-3 text-[13px] text-error"
              >
                {formError}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* LEFT STUDIO COLUMN: Upload Cover Image First + Live Try the Look 3D Preview */}
            <div className="space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface">
                  1. Upload Model Cover Image
                </span>
                {rawCoverFile ? (
                  <button
                    type="button"
                    onClick={clearStagedCover}
                    className="text-[11px] font-medium text-error hover:underline"
                  >
                    Clear new photo
                  </button>
                ) : null}
              </div>

              <label
                htmlFor="outfit-cover"
                className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-outline bg-surface px-4 py-4 text-center transition-colors hover:border-primary"
              >
                <span
                  className="material-symbols-outlined text-[24px] text-primary"
                  aria-hidden="true"
                >
                  upload_file
                </span>
                <span className="text-[12px] font-medium text-on-surface">
                  {rawCoverFile
                    ? rawCoverFile.name
                    : editingId
                      ? 'Drop or click to replace cover photo'
                      : 'Drop or click to upload full-body model photo'}
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  JPG, PNG, or WebP (max 5 MB) · Auto-converted to .webp
                </span>
                <input
                  id="outfit-cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                />
              </label>

              <AdminImageStudioPreview
                imageUrl={activePreviewUrl}
                kind="outfit"
                label={name || 'Outfit preview'}
                cutoutMode={cutoutMode}
                isProcessing={isProcessingCover}
                aiProgress={aiProgress}
                canRunCutout={Boolean(rawCoverFile)}
                onSelectCutoutMode={(nextMode) => {
                  if (rawCoverFile) {
                    void processCover(rawCoverFile, nextMode);
                  }
                }}
              />
            </div>

            {/* RIGHT STUDIO COLUMN: Outfit Details + Select Linked Products */}
            <div className="space-y-5 lg:col-span-7">
            <div className="space-y-4">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface">
                2. Look Details
              </span>

              <div>
                <label
                  htmlFor="outfit-name"
                  className="block text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                >
                  Outfit Name
                </label>
                <input
                  id="outfit-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Minimal Seoul Monochrome"
                  className="mt-1.5 min-h-11 w-full border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>

              <div>
                <label
                  htmlFor="outfit-description"
                  className="block text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                >
                  Styling Description
                </label>
                <textarea
                  id="outfit-description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Relaxed tailoring paired with structured layers."
                  className="mt-1.5 w-full border border-outline bg-surface-container-lowest p-3 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="outfit-gender"
                    className="block text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                  >
                    Model Gender Tag
                  </label>
                  <select
                    id="outfit-gender"
                    value={genderTag}
                    onChange={(e) => setGenderTag(e.target.value as GenderTag)}
                    className="mt-1.5 min-h-11 w-full border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  >
                    <option value="WOMEN">Women</option>
                    <option value="MEN">Men</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="outfit-status"
                    className="block text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant"
                  >
                    Status
                  </label>
                  <select
                    id="outfit-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProductStatus)}
                    className="mt-1.5 min-h-11 w-full border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
              </div>
            </div>

            {/* STEP 3: Select Linked Products (Up to 8, with Search & Subcategory Filter) */}
            <div className="space-y-2.5 border-t border-outline pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface">
                  3. Select Products ({selectedProductIds.length}/
                  {MAX_OUTFIT_PRODUCTS} max)
                </span>
                <span className="text-[11px] tabular-nums text-on-surface-variant">
                  Total: {formatIDR(selectedCombinedTotal)}
                </span>
              </div>

              {selectedProducts.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {selectedProducts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleProductSelection(item.id)}
                      className="inline-flex items-center gap-1 border border-primary/40 bg-primary-container px-2.5 py-1 text-[11px] font-medium text-on-primary-container transition-colors hover:border-error hover:text-error"
                    >
                      <span className="max-w-[160px] truncate">{item.name}</span>
                      <span aria-hidden="true">×</span>
                    </button>
                  ))}
                </div>
              ) : null}

              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder={`Search ${catalogProducts.length} products...`}
                aria-label="Search catalog products for outfit"
                className="min-h-10 w-full border border-outline bg-surface-container-lowest px-3 py-1.5 text-[13px] text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-accent/30"
              />

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'tops', label: 'Tops' },
                    { id: 'bottoms', label: 'Bottoms' },
                    { id: 'shoes', label: 'Shoes' },
                    { id: 'accessories', label: 'Accessories' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setProductSubFilter(tab.id)}
                    className={`border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.06em] transition-colors ${
                      productSubFilter === tab.id
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-outline bg-surface text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="max-h-60 divide-y divide-outline/60 overflow-y-auto border border-outline bg-surface">
                {filteredCatalogProducts.length === 0 ? (
                  <p className="px-3 py-4 text-center text-[12px] text-on-surface-variant">
                    No matching products found.
                  </p>
                ) : (
                  filteredCatalogProducts.map((product) => {
                    const checked = selectedProductIds.includes(product.id);
                    const thumb = resolveAssetUrl(
                      product.images.find((i) => i.isPrimary)?.url ??
                        product.images[0]?.url,
                    );
                    return (
                      <label
                        key={product.id}
                        className={`flex min-h-12 cursor-pointer items-center justify-between gap-2.5 px-3 py-2 text-[13px] transition-colors hover:bg-surface-container-lowest ${
                          checked ? 'bg-primary-container/35' : ''
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProductSelection(product.id)}
                            className="h-4 w-4 shrink-0 accent-primary"
                          />
                          {thumb ? (
                            <img
                              src={thumb}
                              alt=""
                              width={32}
                              height={32}
                              className="h-8 w-8 shrink-0 border border-outline/60 bg-surface-container-lowest object-contain"
                            />
                          ) : null}
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-on-surface">
                              {product.name}
                            </span>
                            <span className="block text-[10px] uppercase tracking-[0.06em] text-on-surface-variant">
                              {product.category.name} · {product.subcategory.name}
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 tabular-nums text-[12px] text-on-surface-variant">
                          {formatIDR(product.price)}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={saveMutation.isPending || isProcessingCover}
                className="min-h-12 flex-1 bg-primary px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary disabled:opacity-50"
              >
                {saveMutation.isPending
                  ? 'Saving...'
                  : editingId
                    ? 'Save Outfit Changes'
                    : 'Create Outfit'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetEditor(false);
                  setActiveSection('list');
                }}
                className="min-h-12 border border-outline px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors hover:border-on-surface"
              >
                Cancel
              </button>
            </div>
            </div>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
