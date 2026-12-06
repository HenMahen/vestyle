import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { resolveAssetUrl } from '@/utils/media';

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
    queryFn: () => fetchAdminProducts({ page: 1, limit: 50 }),
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [genderTag, setGenderTag] = useState<GenderTag>('MEN');
  const [status, setStatus] = useState<ProductStatus>('ACTIVE');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const categories = categoriesQuery.data ?? [];
  const outfits = outfitsQuery.data ?? [];
  const catalogProducts = productsQuery.data?.data ?? [];

  function resetEditor() {
    setEditingId(null);
    setName('');
    setDescription('');
    setGenderTag('MEN');
    setStatus('ACTIVE');
    setSelectedProductIds([]);
    setCoverFile(null);
    setFormError(null);
  }

  function startEditing(outfit: OutfitDetail) {
    setEditingId(outfit.id);
    setName(outfit.name);
    setDescription(outfit.description ?? '');
    setGenderTag(outfit.genderTag);
    setStatus(outfit.status);
    setSelectedProductIds(outfit.products.map((p) => p.id));
    setCoverFile(null);
    setFormError(null);
    setFeedback(null);
  }

  function toggleProductSelection(productId: string) {
    setFormError(null);
    setSelectedProductIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 4) {
        setFormError('An outfit can contain a maximum of 4 products.');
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

      if (coverFile) {
        saved = await uploadOutfitCoverImage(saved.id, coverFile);
      }
      return saved;
    },
    onSuccess: (saved) => {
      setFeedback(
        editingId
          ? `Outfit "${saved.name}" updated.`
          : `Outfit "${saved.name}" created.`,
      );
      resetEditor();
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
    if (selectedProductIds.length < 1 || selectedProductIds.length > 4) {
      setFormError('Select between 1 and 4 catalog products for this outfit.');
      return;
    }

    saveMutation.mutate();
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setCoverFile(file);
  }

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
        {editingId ? (
          <button
            type="button"
            onClick={resetEditor}
            className="inline-flex min-h-11 items-center gap-2 bg-primary px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              add
            </span>
            New Outfit
          </button>
        ) : null}
      </header>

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

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="Outfit collections list"
          className="space-y-4 lg:col-span-7"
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
                Use the editor panel to combine up to 4 garments into a Try the
                Look set.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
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
                    <div className="h-44 w-32 shrink-0 overflow-hidden border border-outline bg-surface-container-low">
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={outfit.name}
                          className="h-full w-full object-cover"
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

        <aside className="border border-outline bg-surface-container-lowest p-6 lg:sticky lg:top-6 lg:col-span-5">
          <div className="border-b border-outline pb-4">
            <p className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
              Lookbook Editor
            </p>
            <h2 className="mt-1 font-headline text-[26px] font-medium text-on-surface">
              {editingId ? 'Edit Outfit Collection' : 'Add Outfit Collection'}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
                className="mt-1.5 min-h-11 w-full border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] text-on-surface focus:border-primary focus:outline-none"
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
                className="mt-1.5 w-full border border-outline bg-surface-container-lowest p-3 text-[14px] text-on-surface focus:border-primary focus:outline-none"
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
                  className="mt-1.5 min-h-11 w-full border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                >
                  <option value="MEN">Men</option>
                  <option value="WOMEN">Women</option>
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
                  className="mt-1.5 min-h-11 w-full border border-outline bg-surface-container-lowest px-3 py-2 text-[14px] text-on-surface focus:border-primary focus:outline-none"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                Editorial Cover Image (JPG/PNG/WebP, max 5 MB)
              </span>
              <label
                htmlFor="outfit-cover"
                className="mt-1.5 flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-outline bg-surface px-4 py-4 text-center transition-colors hover:border-primary"
              >
                <span
                  className="material-symbols-outlined text-[22px] text-primary"
                  aria-hidden="true"
                >
                  upload_file
                </span>
                <span className="text-[12px] font-medium text-on-surface">
                  {coverFile ? coverFile.name : 'Choose cover portrait image'}
                </span>
                <input
                  id="outfit-cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                Select Products ({selectedProductIds.length}/4 max)
              </p>
              <div className="mt-2 max-h-56 divide-y divide-outline/60 overflow-y-auto border border-outline bg-surface">
                {catalogProducts.map((product) => {
                  const checked = selectedProductIds.includes(product.id);
                  return (
                    <label
                      key={product.id}
                      className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3 py-2 text-[13px] transition-colors hover:bg-surface-container-lowest"
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProductSelection(product.id)}
                          className="h-4 w-4 accent-primary"
                        />
                        <span className="text-on-surface">{product.name}</span>
                      </span>
                      <span className="tabular-nums text-[12px] text-on-surface-variant">
                        {formatIDR(product.price)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="min-h-11 flex-1 bg-primary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors hover:bg-secondary disabled:opacity-50"
              >
                {saveMutation.isPending
                  ? 'Saving...'
                  : editingId
                    ? 'Save Outfit Changes'
                    : 'Create Outfit'}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={resetEditor}
                  className="min-h-11 border border-outline px-4 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface"
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
}
