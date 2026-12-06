import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAddress,
  deleteAddress,
  fetchMyAddresses,
  setDefaultAddress,
  updateAddress,
} from '@/services/addresses.service';
import { ApiClientError } from '@/services/api-client';
import type { AddressItem } from '@/types/customer.types';

export function AddressBookSection() {
  const queryClient = useQueryClient();

  const {
    data: addresses = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['my-addresses'],
    queryFn: fetchMyAddresses,
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function openAddForm() {
    setEditingId(null);
    setLabel('Home');
    setRecipientName('');
    setPhoneNumber('');
    setAddressLine('');
    setCity('');
    setProvince('');
    setPostalCode('');
    setIsDefault(addresses.length === 0);
    setFormError(null);
    setFeedback(null);
    setIsFormOpen(true);
  }

  function openEditForm(address: AddressItem) {
    setEditingId(address.id);
    setLabel(address.label);
    setRecipientName(address.recipientName);
    setPhoneNumber(address.phoneNumber);
    setAddressLine(address.addressLine);
    setCity(address.city);
    setProvince(address.province);
    setPostalCode(address.postalCode);
    setIsDefault(address.isDefault);
    setFormError(null);
    setFeedback(null);
    setIsFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFeedback(null);

    if (!/^\d{5}$/.test(postalCode.trim())) {
      setFormError('Postal code must be exactly 5 digits.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        label: label.trim(),
        recipientName: recipientName.trim(),
        phoneNumber: phoneNumber.trim(),
        addressLine: addressLine.trim(),
        city: city.trim(),
        province: province.trim(),
        postalCode: postalCode.trim(),
        isDefault,
      };

      if (editingId) {
        await updateAddress(editingId, payload);
        setFeedback('Shipping address updated.');
      } else {
        await createAddress(payload);
        setFeedback('Shipping address saved.');
      }

      setIsFormOpen(false);
      setEditingId(null);
      await queryClient.invalidateQueries({ queryKey: ['my-addresses'] });
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.errors?.[0]?.message || err.message
          : 'Unable to save shipping address.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSetDefault(addressId: string) {
    setFormError(null);
    try {
      await setDefaultAddress(addressId);
      setFeedback('Default shipping address updated.');
      await queryClient.invalidateQueries({ queryKey: ['my-addresses'] });
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update default address.',
      );
    }
  }

  async function handleDelete(addressId: string) {
    setFormError(null);
    try {
      await deleteAddress(addressId);
      setConfirmDeleteId(null);
      setFeedback('Shipping address removed.');
      await queryClient.invalidateQueries({ queryKey: ['my-addresses'] });
    } catch (err) {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to delete address.',
      );
    }
  }

  return (
    <section
      aria-labelledby="addresses-heading"
      className="flex flex-col gap-6 border border-outline bg-surface-container-lowest p-6 md:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-4">
        <div>
          <h2
            id="addresses-heading"
            className="font-headline text-[28px] font-medium text-on-surface"
          >
            Manage Shipping Addresses
          </h2>
          <p className="mt-0.5 text-[14px] text-on-surface-variant">
            Saved Indonesian delivery destinations.
          </p>
        </div>

        {!isFormOpen ? (
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex min-h-10 items-center gap-1 border border-on-surface bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface transition-colors duration-150 hover:bg-secondary hover:text-on-secondary"
          >
            <span
              className="material-symbols-outlined text-[16px]"
              aria-hidden="true"
            >
              add
            </span>
            <span>Add Address</span>
          </button>
        ) : null}
      </div>

      {feedback ? (
        <div
          role="status"
          className="bg-primary-container px-4 py-2.5 text-[13px] text-on-primary-container"
        >
          {feedback}
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="border border-error bg-surface px-4 py-2.5 text-[13px] text-error"
        >
          {formError}
        </div>
      ) : null}

      {isFormOpen ? (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="grid grid-cols-1 gap-4 border border-outline bg-surface p-5 sm:grid-cols-2"
          noValidate
        >
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary sm:col-span-2">
            {editingId ? 'Edit Shipping Address' : 'New Shipping Address'}
          </span>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="addr-label"
              className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
            >
              Address Label
            </label>
            <input
              id="addr-label"
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Home or Office"
              className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="addr-recipient"
              className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
            >
              Recipient Name
            </label>
            <input
              id="addr-recipient"
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Recipient full name"
              className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="addr-phone"
              className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
            >
              Phone Number
            </label>
            <input
              id="addr-phone"
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+62 812..."
              className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] tabular-nums focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="addr-postal"
              className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
            >
              Postal Code (5 digits)
            </label>
            <input
              id="addr-postal"
              type="text"
              inputMode="numeric"
              maxLength={5}
              required
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="12190"
              className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] tabular-nums focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-1 sm:col-span-2">
            <label
              htmlFor="addr-line"
              className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
            >
              Street Address
            </label>
            <textarea
              id="addr-line"
              rows={2}
              required
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="Street name, house number, district"
              className="border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="addr-city"
              className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
            >
              City / Regency
            </label>
            <input
              id="addr-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Jakarta Selatan"
              className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="addr-province"
              className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
            >
              Province
            </label>
            <input
              id="addr-province"
              type="text"
              required
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              placeholder="DKI Jakarta"
              className="min-h-11 border border-outline bg-surface-container-lowest px-3.5 py-2 text-[14px] focus:border-primary"
            />
          </div>

          <label
            htmlFor="addr-default"
            className="inline-flex min-h-11 items-center gap-2 text-[14px] text-on-surface sm:col-span-2"
          >
            <input
              id="addr-default"
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            <span>Set as default shipping address</span>
          </label>

          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 bg-primary px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
            >
              {isSubmitting
                ? 'Saving...'
                : editingId
                  ? 'Save Changes'
                  : 'Save Address'}
            </button>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="min-h-11 border border-outline bg-surface-container-lowest px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface hover:border-on-surface"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div>
        {isLoading ? (
          <p role="status" className="text-[14px] text-on-surface-variant">
            Loading saved shipping addresses...
          </p>
        ) : error ? (
          <div role="alert" className="text-[14px] text-error">
            <p>Unable to load shipping addresses.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-2 min-h-10 border border-outline px-4 text-[12px] uppercase text-on-surface"
            >
              Retry
            </button>
          </div>
        ) : addresses.length === 0 ? (
          <p className="text-[14px] text-on-surface-variant">
            You have no saved shipping addresses yet. Add one now to speed up
            checkout.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {addresses.map((address) => (
              <article
                key={address.id}
                className={`flex flex-col gap-2.5 border bg-surface-container-lowest p-4 ${
                  address.isDefault ? 'border-primary' : 'border-outline'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-medium text-on-surface">
                      {address.label}
                    </span>
                    {address.isDefault ? (
                      <span className="bg-primary px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[1px] text-on-primary">
                        Default
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!address.isDefault ? (
                      <button
                        type="button"
                        onClick={() => void handleSetDefault(address.id)}
                        className="min-h-9 text-[11px] font-medium uppercase tracking-[1px] text-primary hover:underline"
                      >
                        Set Default
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => openEditForm(address)}
                      className="min-h-9 text-[11px] font-medium uppercase tracking-[1px] text-on-surface hover:text-primary"
                    >
                      Edit
                    </button>
                    {confirmDeleteId === address.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(address.id)}
                        className="min-h-9 bg-error px-3 py-1 text-[11px] font-medium uppercase tracking-[1px] text-on-error"
                      >
                        Confirm Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(address.id)}
                        className="min-h-9 text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant hover:text-error"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-[14px] leading-[1.6] text-on-surface-variant">
                  {address.recipientName} · {address.addressLine},{' '}
                  {address.city}, {address.province} {address.postalCode} ·{' '}
                  {address.phoneNumber}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
