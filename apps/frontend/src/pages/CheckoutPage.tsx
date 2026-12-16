import { useMemo, useState, type FormEvent } from 'react';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { CheckoutPageSkeleton } from '@/components/shared/CatalogSkeletons';
import { ToastContainer } from '@/components/shared/ToastContainer';
import { createAddress, fetchMyAddresses } from '@/services/addresses.service';
import { ApiClientError } from '@/services/api-client';
import { fetchPublicStoreSettings } from '@/services/dashboard.service';
import { createOrder } from '@/services/orders.service';
import { fetchPublicProductDetail } from '@/services/products.service';
import { useCartStore } from '@/stores/cart.store';
import { useToastStore } from '@/stores/toast.store';
import type { CreateAddressInput } from '@/types/customer.types';
import type { PaymentMethod, PriceChangeItem } from '@/types/order.types';
import { formatIDR } from '@/utils/currency';
import { resolveAssetUrl } from '@/utils/media';

const DEFAULT_SHIPPING_FEE = 15000;

const BANK_CHANNELS = ['BCA', 'Mandiri', 'BNI', 'BRI'] as const;
const EWALLET_CHANNELS = ['QRIS', 'GoPay', 'ShopeePay'] as const;

const EMPTY_ADDRESS_FORM: CreateAddressInput = {
  label: 'Home',
  recipientName: '',
  phoneNumber: '',
  addressLine: '',
  city: '',
  province: '',
  postalCode: '',
  isDefault: false,
};

export function CheckoutPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const cartItems = useCartStore((state) => state.items);
  const acceptUpdatedPrice = useCartStore((state) => state.acceptUpdatedPrice);
  const removeItems = useCartStore((state) => state.removeItems);
  const pushToast = useToastStore((state) => state.pushToast);

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  );
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('E_WALLET');
  const [simulatedChannel, setSimulatedChannel] = useState<string>('QRIS');

  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addressForm, setAddressForm] =
    useState<CreateAddressInput>(EMPTY_ADDRESS_FORM);
  const [addressFormError, setAddressFormError] = useState<string | null>(null);

  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [backendPriceChanges, setBackendPriceChanges] = useState<
    PriceChangeItem[]
  >([]);

  const addressesQuery = useQuery({
    queryKey: ['my-addresses'],
    queryFn: fetchMyAddresses,
  });

  const addresses = useMemo(
    () => addressesQuery.data ?? [],
    [addressesQuery.data],
  );

  const activeAddressId = useMemo(() => {
    if (
      selectedAddressId &&
      addresses.some((addr) => addr.id === selectedAddressId)
    ) {
      return selectedAddressId;
    }
    const defaultAddr = addresses.find((addr) => addr.isDefault);
    return defaultAddr?.id ?? addresses[0]?.id ?? null;
  }, [selectedAddressId, addresses]);

  const uniqueProductIds = useMemo(
    () => Array.from(new Set(cartItems.map((item) => item.productId))),
    [cartItems],
  );

  const productQueries = useQueries({
    queries: uniqueProductIds.map((productId) => ({
      queryKey: ['product-detail', productId],
      queryFn: () => fetchPublicProductDetail(productId),
      retry: false,
    })),
  });

  const productMap = useMemo(() => {
    const map = new Map<
      string,
      NonNullable<(typeof productQueries)[number]['data']>
    >();
    uniqueProductIds.forEach((id, index) => {
      const data = productQueries[index]?.data;
      if (data) {
        map.set(id, data);
      }
    });
    return map;
  }, [uniqueProductIds, productQueries]);

  const isProductsLoading = productQueries.some((q) => q.isLoading);

  const hydratedItems = cartItems.map((entry) => {
    const product = productMap.get(entry.productId) ?? null;
    const variant =
      product?.variants.find((v) => v.id === entry.variantId) ?? null;
    const availableStock = variant?.availableStock ?? 0;
    const isAvailable = Boolean(product && variant && availableStock > 0);
    const livePrice = variant ? variant.price : entry.approvedPrice;
    const priceChanged = isAvailable && livePrice !== entry.approvedPrice;
    const effectiveQty = isAvailable
      ? Math.min(entry.quantity, availableStock)
      : entry.quantity;

    return {
      entry,
      product,
      variant,
      availableStock,
      isAvailable,
      livePrice,
      priceChanged,
      effectiveQty,
    };
  });

  const checkoutItems = hydratedItems.filter(
    (item) => item.entry.selected && item.isAvailable,
  );
  const skippedOutOfStockCount = hydratedItems.filter(
    (item) => item.entry.selected && !item.isAvailable,
  ).length;
  const livePriceChangedItems = checkoutItems.filter(
    (item) => item.priceChanged,
  );

  const storeSettingsQuery = useQuery({
    queryKey: ['public-store-settings'],
    queryFn: fetchPublicStoreSettings,
    staleTime: 60_000,
  });
  const liveFlatShippingFee =
    storeSettingsQuery.data?.flatShippingFee ?? DEFAULT_SHIPPING_FEE;

  const subtotal = checkoutItems.reduce(
    (sum, item) => sum + item.livePrice * item.effectiveQty,
    0,
  );
  const shippingFee = checkoutItems.length > 0 ? liveFlatShippingFee : 0;
  const total = subtotal + shippingFee;

  const createAddressMutation = useMutation({
    mutationFn: createAddress,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['my-addresses'] });
      setSelectedAddressId(created.id);
      setAddressForm(EMPTY_ADDRESS_FORM);
      setAddressFormError(null);
      setShowAddAddress(false);
      pushToast('Shipping address added', 'success');
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setAddressFormError(error.errors?.[0]?.message || error.message);
      } else {
        setAddressFormError('Unable to save address. Please try again.');
      }
    },
  });

  const placeOrderMutation = useMutation({
    mutationFn: createOrder,
    onSuccess: (order) => {
      const orderedVariantIds = order.items.map((item) => item.variantId);
      removeItems(orderedVariantIds);
      void queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      for (const productId of uniqueProductIds) {
        void queryClient.invalidateQueries({
          queryKey: ['product-detail', productId],
        });
      }
      pushToast(
        `Order ${order.orderNumber} created. Opening Midtrans Sandbox payment...`,
        'success',
      );
      navigate(
        `/orders?orderId=${encodeURIComponent(order.id)}&payNow=1&channel=${encodeURIComponent(simulatedChannel)}`,
        {
          replace: true,
        },
      );
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        if (
          error.statusCode === 409 &&
          error.data &&
          typeof error.data === 'object'
        ) {
          const payload = error.data as { priceChanges?: PriceChangeItem[] };
          if (
            Array.isArray(payload.priceChanges) &&
            payload.priceChanges.length > 0
          ) {
            setBackendPriceChanges(payload.priceChanges);
            setCheckoutError(
              'Product prices changed while preparing checkout. Review and accept the updated prices below before placing your order.',
            );
            return;
          }
        }
        setCheckoutError(error.errors?.[0]?.message || error.message);
      } else {
        setCheckoutError('Unable to create order right now. Please try again.');
      }
    },
  });

  function handleSaveNewAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAddressFormError(null);

    if (addressForm.recipientName.trim().length < 2) {
      setAddressFormError('Recipient name must be at least 2 characters.');
      return;
    }
    if (addressForm.phoneNumber.trim().length < 8) {
      setAddressFormError('Phone number must be at least 8 digits.');
      return;
    }
    if (addressForm.addressLine.trim().length < 5) {
      setAddressFormError('Full street address must be at least 5 characters.');
      return;
    }
    if (!/^\d{5}$/.test(addressForm.postalCode.trim())) {
      setAddressFormError('Postal code must be exactly 5 digits.');
      return;
    }

    createAddressMutation.mutate({
      label: addressForm.label.trim() || 'Home',
      recipientName: addressForm.recipientName.trim(),
      phoneNumber: addressForm.phoneNumber.trim(),
      addressLine: addressForm.addressLine.trim(),
      city: addressForm.city.trim(),
      province: addressForm.province.trim(),
      postalCode: addressForm.postalCode.trim(),
      isDefault: addresses.length === 0 ? true : addressForm.isDefault,
    });
  }

  function handleAcceptAllPriceChanges() {
    for (const item of livePriceChangedItems) {
      acceptUpdatedPrice(item.entry.variantId, item.livePrice);
    }
    for (const change of backendPriceChanges) {
      acceptUpdatedPrice(change.variantId, change.newPrice);
    }
    setBackendPriceChanges([]);
    setCheckoutError(null);
    for (const productId of uniqueProductIds) {
      void queryClient.invalidateQueries({
        queryKey: ['product-detail', productId],
      });
    }
    pushToast(
      'Updated prices approved. You may now place your order.',
      'success',
    );
  }

  function handlePlaceOrder() {
    setCheckoutError(null);
    setBackendPriceChanges([]);

    if (!activeAddressId) {
      setCheckoutError(
        'Select or add a shipping address before placing your order.',
      );
      return;
    }
    if (checkoutItems.length === 0) {
      setCheckoutError('No available items are selected for checkout.');
      return;
    }
    if (livePriceChangedItems.length > 0) {
      setCheckoutError('Accept the updated prices before placing your order.');
      return;
    }

    placeOrderMutation.mutate({
      addressId: activeAddressId,
      paymentMethod,
      items: checkoutItems.map((item) => ({
        variantId: item.entry.variantId,
        quantity: item.effectiveQty,
        expectedUnitPrice: item.entry.approvedPrice,
      })),
    });
  }

  const hasPriceConflict =
    livePriceChangedItems.length > 0 || backendPriceChanges.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-surface-container-lowest text-on-surface">
      {/* Focused checkout header */}
      <header className="sticky top-0 z-30 w-full border-b border-outline bg-surface-container-lowest">
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center font-headline text-[26px] font-medium uppercase tracking-[0.18em] text-on-surface transition-colors duration-150 hover:text-primary md:text-[34px]"
          >
            VESTYLE
          </Link>

          <div className="flex items-center gap-5">
            <span className="hidden items-center gap-1.5 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant sm:inline-flex">
              <span
                className="material-symbols-outlined text-[16px] text-primary"
                aria-hidden="true"
              >
                lock
              </span>
              <span>Secure Checkout</span>
            </span>

            <Link
              to="/cart"
              className="inline-flex min-h-11 items-center gap-1.5 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface transition-colors duration-150 hover:text-primary"
            >
              <span
                className="material-symbols-outlined text-[16px]"
                aria-hidden="true"
              >
                arrow_back
              </span>
              <span>Back to Cart</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-10 sm:px-8 lg:px-12 lg:py-12">
        <div className="mb-10 flex flex-col gap-1 border-b border-outline pb-6">
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-on-surface-variant">
            Midtrans Sandbox Checkout
          </span>
          <h1 className="font-headline text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] text-on-surface md:text-[44px]">
            Checkout
          </h1>
        </div>

        {isProductsLoading ? (
          <CheckoutPageSkeleton />
        ) : checkoutItems.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-outline bg-surface p-12 text-center">
            <span
              className="material-symbols-outlined text-[36px] text-on-surface-variant"
              aria-hidden="true"
            >
              shopping_bag
            </span>
            <h2 className="font-headline text-[24px] font-semibold text-on-surface">
              No eligible items selected for checkout
            </h2>
            <p className="max-w-md text-[14px] text-on-surface-variant">
              Return to your shopping cart to select in-stock garments before
              checking out.
            </p>
            <Link
              to="/cart"
              className="mt-2 inline-flex min-h-12 items-center rounded-full bg-primary px-8 py-3 text-[13px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary"
            >
              Return to Cart
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Checkout steps */}
            <div className="flex flex-col gap-12 lg:col-span-7">
              {skippedOutOfStockCount > 0 ? (
                <div
                  role="status"
                  className="rounded-xl border border-error/40 bg-surface px-4 py-3 text-[13px] text-error"
                >
                  {skippedOutOfStockCount} selected cart item
                  {skippedOutOfStockCount === 1 ? ' is' : 's are'} currently out
                  of stock and excluded from this order.
                </div>
              ) : null}

              {/* 1. Shipping Address */}
              <section
                aria-labelledby="step-address-heading"
                className="flex flex-col gap-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
                  <h2
                    id="step-address-heading"
                    className="font-headline text-[28px] font-medium text-on-surface"
                  >
                    Shipping Address
                  </h2>
                  <div className="flex items-center gap-4">
                    <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                      Step 1 of 3
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddAddress((prev) => !prev);
                        setAddressFormError(null);
                      }}
                      className="inline-flex min-h-10 items-center gap-1 border border-on-surface bg-surface-container-lowest px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[1px] text-on-surface transition-colors duration-150 hover:bg-secondary hover:text-on-secondary"
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        aria-hidden="true"
                      >
                        {showAddAddress ? 'close' : 'add'}
                      </span>
                      <span>{showAddAddress ? 'Cancel' : 'Add Address'}</span>
                    </button>
                  </div>
                </div>

                {addressesQuery.isLoading ? (
                  <p
                    role="status"
                    className="text-[13px] text-on-surface-variant"
                  >
                    Loading your saved shipping addresses...
                  </p>
                ) : addressesQuery.isError ? (
                  <p role="alert" className="text-[13px] text-error">
                    Unable to load saved addresses. Add a new address below.
                  </p>
                ) : addresses.length === 0 && !showAddAddress ? (
                  <div className="rounded-2xl border border-outline bg-surface p-5 text-[14px] text-on-surface-variant">
                    <p>
                      You have no saved shipping addresses yet. Add a delivery
                      address to continue checkout.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddAddress(true)}
                      className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary hover:bg-secondary"
                    >
                      Add Shipping Address
                    </button>
                  </div>
                ) : (
                  <div
                    role="radiogroup"
                    aria-label="Select shipping address"
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    {addresses.map((address) => {
                      const isSelected = activeAddressId === address.id;
                      return (
                        <label
                          key={address.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors duration-150 ${
                            isSelected
                              ? 'border-on-surface bg-surface'
                              : 'border-outline bg-surface-container-lowest hover:border-on-surface'
                          }`}
                        >
                          <input
                            type="radio"
                            name="shipping-address"
                            value={address.id}
                            checked={isSelected}
                            onChange={() => setSelectedAddressId(address.id)}
                            className="mt-1 h-4 w-4 accent-primary"
                          />
                          <div className="min-w-0 flex-1 text-[13px]">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-on-surface">
                                {address.label}
                              </span>
                              {address.isDefault ? (
                                <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[1px] text-on-primary">
                                  Default
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 font-medium text-on-surface">
                              {address.recipientName}
                            </p>
                            <p className="tabular-nums text-on-surface-variant">
                              {address.phoneNumber}
                            </p>
                            <p className="mt-1 leading-[1.55] text-on-surface-variant">
                              {address.addressLine}, {address.city},{' '}
                              {address.province} {address.postalCode}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}

                {showAddAddress ? (
                  <form
                    onSubmit={handleSaveNewAddress}
                    className="rounded-2xl border border-outline bg-surface p-6"
                  >
                    <h3 className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
                      New Shipping Address
                    </h3>

                    {addressFormError ? (
                      <p
                        role="alert"
                        className="mt-3 rounded-xl border border-error/40 bg-surface-container-lowest px-3.5 py-2.5 text-[13px] text-error"
                      >
                        {addressFormError}
                      </p>
                    ) : null}

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="checkout-addr-label"
                          className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                        >
                          Address Label
                        </label>
                        <input
                          id="checkout-addr-label"
                          type="text"
                          required
                          value={addressForm.label}
                          onChange={(e) =>
                            setAddressForm((prev) => ({
                              ...prev,
                              label: e.target.value,
                            }))
                          }
                          placeholder="Home or Office"
                          className="min-h-11 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-on-surface"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="checkout-addr-recipient"
                          className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                        >
                          Recipient Name
                        </label>
                        <input
                          id="checkout-addr-recipient"
                          type="text"
                          required
                          value={addressForm.recipientName}
                          onChange={(e) =>
                            setAddressForm((prev) => ({
                              ...prev,
                              recipientName: e.target.value,
                            }))
                          }
                          placeholder="Full name"
                          className="min-h-11 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-on-surface"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="checkout-addr-phone"
                          className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                        >
                          Phone Number
                        </label>
                        <input
                          id="checkout-addr-phone"
                          type="tel"
                          required
                          value={addressForm.phoneNumber}
                          onChange={(e) =>
                            setAddressForm((prev) => ({
                              ...prev,
                              phoneNumber: e.target.value,
                            }))
                          }
                          placeholder="+62 812..."
                          className="min-h-11 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[14px] tabular-nums text-on-surface focus:border-on-surface"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="checkout-addr-postal"
                          className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                        >
                          Postal Code (5 digits)
                        </label>
                        <input
                          id="checkout-addr-postal"
                          type="text"
                          inputMode="numeric"
                          maxLength={5}
                          required
                          value={addressForm.postalCode}
                          onChange={(e) =>
                            setAddressForm((prev) => ({
                              ...prev,
                              postalCode: e.target.value,
                            }))
                          }
                          placeholder="12190"
                          className="min-h-11 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[14px] tabular-nums text-on-surface focus:border-on-surface"
                        />
                      </div>

                      <div className="flex flex-col gap-1 sm:col-span-2">
                        <label
                          htmlFor="checkout-addr-line"
                          className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                        >
                          Street Address
                        </label>
                        <input
                          id="checkout-addr-line"
                          type="text"
                          required
                          value={addressForm.addressLine}
                          onChange={(e) =>
                            setAddressForm((prev) => ({
                              ...prev,
                              addressLine: e.target.value,
                            }))
                          }
                          placeholder="Street name, house number, district"
                          className="min-h-11 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-on-surface"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="checkout-addr-city"
                          className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                        >
                          City / Regency
                        </label>
                        <input
                          id="checkout-addr-city"
                          type="text"
                          required
                          value={addressForm.city}
                          onChange={(e) =>
                            setAddressForm((prev) => ({
                              ...prev,
                              city: e.target.value,
                            }))
                          }
                          placeholder="Jakarta Selatan"
                          className="min-h-11 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-on-surface"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="checkout-addr-province"
                          className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                        >
                          Province
                        </label>
                        <input
                          id="checkout-addr-province"
                          type="text"
                          required
                          value={addressForm.province}
                          onChange={(e) =>
                            setAddressForm((prev) => ({
                              ...prev,
                              province: e.target.value,
                            }))
                          }
                          placeholder="DKI Jakarta"
                          className="min-h-11 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-on-surface"
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setShowAddAddress(false)}
                        className="min-h-11 rounded-full border border-outline bg-surface-container-lowest px-5 py-2 text-[12px] font-medium uppercase tracking-[0.06em] text-on-surface hover:border-on-surface"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={createAddressMutation.isPending}
                        className="min-h-11 rounded-full bg-primary px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary hover:bg-secondary disabled:opacity-50"
                      >
                        {createAddressMutation.isPending
                          ? 'Saving...'
                          : 'Save & Use Address'}
                      </button>
                    </div>
                  </form>
                ) : null}
              </section>

              {/* 2. Shipping Cost */}
              <section
                aria-labelledby="step-shipping-heading"
                className="flex flex-col gap-5"
              >
                <div className="flex items-center justify-between border-b border-outline pb-3">
                  <h2
                    id="step-shipping-heading"
                    className="font-headline text-[28px] font-medium text-on-surface"
                  >
                    Shipping Rate
                  </h2>
                  <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                    Step 2 of 3
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl border border-on-surface bg-surface p-5">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-medium text-on-surface">
                      Standard Flat Rate Delivery
                    </span>
                    <span className="text-[13px] text-on-surface-variant">
                      Fixed store shipping rate across Indonesia, verified by
                      the backend upon order creation.
                    </span>
                  </div>
                  <span className="shrink-0 text-[15px] font-medium tabular-nums text-primary">
                    {formatIDR(shippingFee)}
                  </span>
                </div>
              </section>

              {/* Payment method channels */}
              <section
                aria-labelledby="step-payment-heading"
                className="flex flex-col gap-5"
              >
                <div className="flex items-center justify-between border-b border-outline pb-3">
                  <h2
                    id="step-payment-heading"
                    className="font-headline text-[28px] font-medium text-on-surface"
                  >
                    Payment Method
                  </h2>
                  <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                    Step 3 of 3
                  </span>
                </div>

                <div
                  role="tablist"
                  aria-label="Midtrans Sandbox payment methods"
                  className="grid grid-cols-2 gap-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={paymentMethod === 'E_WALLET'}
                    onClick={() => {
                      setPaymentMethod('E_WALLET');
                      setSimulatedChannel('QRIS');
                    }}
                    className={`min-h-12 rounded-xl border px-4 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] transition-colors duration-150 ${
                      paymentMethod === 'E_WALLET'
                        ? 'border-on-surface bg-secondary text-on-secondary'
                        : 'border-outline bg-surface-container-lowest text-on-surface hover:border-on-surface'
                    }`}
                  >
                    QRIS &amp; E-Wallet
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={paymentMethod === 'BANK_TRANSFER'}
                    onClick={() => {
                      setPaymentMethod('BANK_TRANSFER');
                      setSimulatedChannel('BCA');
                    }}
                    className={`min-h-12 rounded-xl border px-4 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] transition-colors duration-150 ${
                      paymentMethod === 'BANK_TRANSFER'
                        ? 'border-on-surface bg-secondary text-on-secondary'
                        : 'border-outline bg-surface-container-lowest text-on-surface hover:border-on-surface'
                    }`}
                  >
                    Bank Transfer (VA)
                  </button>
                </div>

                <div className="flex flex-col gap-4 rounded-2xl border border-outline bg-surface-container-lowest p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface-variant">
                      {paymentMethod === 'E_WALLET'
                        ? 'Preferred Midtrans QRIS / Digital Wallet'
                        : 'Preferred Midtrans Virtual Account Bank'}
                    </span>
                    <span className="rounded-full bg-primary-container px-2.5 py-1 text-[10px] font-medium uppercase tracking-[1px] text-on-primary-container">
                      Midtrans Sandbox
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(paymentMethod === 'BANK_TRANSFER'
                      ? BANK_CHANNELS
                      : EWALLET_CHANNELS
                    ).map((channel) => {
                      const active = simulatedChannel === channel;
                      return (
                        <button
                          key={channel}
                          type="button"
                          onClick={() => setSimulatedChannel(channel)}
                          className={`min-h-11 rounded-xl border px-3 py-2 text-[12px] font-medium uppercase tracking-[0.06em] transition-colors duration-150 ${
                            active
                              ? 'border-on-surface bg-surface text-on-surface'
                              : 'border-outline bg-surface-container-lowest text-on-surface-variant hover:border-on-surface hover:text-on-surface'
                          }`}
                        >
                          {channel}
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-[13px] leading-[1.6] text-on-surface-variant">
                    Powered by Midtrans Sandbox (test environment, no real funds
                    charged). Clicking Place Order reserves stock for 60 minutes
                    and opens the Midtrans Snap QRIS / Virtual Account payment
                    pop-up.
                  </p>
                  {paymentMethod === 'E_WALLET' && total > 10_000_000 ? (
                    <p
                      role="note"
                      className="border border-outline bg-surface px-3.5 py-2 text-[12px] leading-[1.5] text-on-surface"
                    >
                      QRIS / E-Wallet transactions in Indonesia are capped at{' '}
                      <strong>Rp 10.000.000</strong>. Midtrans Snap will
                      automatically provide Bank Virtual Account options for this{' '}
                      <strong>{formatIDR(total)}</strong> order.
                    </p>
                  ) : null}
                </div>
              </section>
            </div>

            {/* Sticky order summary */}
            <aside
              aria-labelledby="checkout-summary-heading"
              className="sticky top-28 flex flex-col gap-6 rounded-2xl border border-outline bg-surface p-6 lg:col-span-5"
            >
              <div className="flex items-center justify-between border-b border-outline pb-4">
                <h2
                  id="checkout-summary-heading"
                  className="font-headline text-[28px] font-medium text-on-surface"
                >
                  Order Summary
                </h2>
                <span className="text-[11px] font-medium uppercase tracking-[1.1px] tabular-nums text-on-surface-variant">
                  {checkoutItems.length} Item
                  {checkoutItems.length === 1 ? '' : 's'}
                </span>
              </div>

              <ul className="flex flex-col divide-y divide-outline">
                {checkoutItems.map(
                  ({ entry, product, variant, livePrice, effectiveQty }) => {
                    const primaryImage =
                      product?.images.find((i) => i.isPrimary) ??
                      product?.images[0];
                    const imageUrl = resolveAssetUrl(primaryImage?.url);
                    return (
                      <li
                        key={entry.variantId}
                        className="flex items-center justify-between gap-4 py-3.5 first:pt-0"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-lg border border-outline bg-surface-container-lowest">
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={product?.name ?? ''}
                                width={56}
                                height={74}
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-headline text-[19px] font-medium text-on-surface">
                              {product?.name}
                            </p>
                            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-on-surface-variant">
                              {variant?.color || 'Default'} ·{' '}
                              {variant?.size || 'One Size'} · Qty {effectiveQty}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-[14px] tabular-nums text-on-surface">
                          {formatIDR(livePrice * effectiveQty)}
                        </span>
                      </li>
                    );
                  },
                )}
              </ul>

              <dl className="flex flex-col gap-2.5 border-t border-outline pt-4 text-[14px]">
                <div className="flex items-center justify-between">
                  <dt className="text-on-surface-variant">Subtotal</dt>
                  <dd className="tabular-nums text-on-surface">
                    {formatIDR(subtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-on-surface-variant">Flat Shipping</dt>
                  <dd className="tabular-nums text-on-surface">
                    {formatIDR(shippingFee)}
                  </dd>
                </div>
              </dl>

              <div className="flex items-baseline justify-between gap-4 border-t border-outline pt-4">
                <span className="text-[16px] font-medium text-on-surface">
                  Total Payment
                </span>
                <span className="font-headline text-[28px] font-medium tabular-nums text-on-surface">
                  {formatIDR(total)}
                </span>
              </div>

              {hasPriceConflict ? (
                <div
                  role="alert"
                  className="rounded-xl border border-error/40 bg-surface-container-lowest p-4 text-[12px]"
                >
                  <p className="font-medium text-error">
                    Price changes detected before order creation:
                  </p>
                  <ul className="mt-2 space-y-1 text-on-surface">
                    {(backendPriceChanges.length > 0
                      ? backendPriceChanges
                      : livePriceChangedItems.map((item) => ({
                          variantId: item.entry.variantId,
                          productName: item.product?.name ?? 'Garment',
                          oldPrice: item.entry.approvedPrice,
                          newPrice: item.livePrice,
                        }))
                    ).map((change) => (
                      <li key={change.variantId} className="tabular-nums">
                        {change.productName}: {formatIDR(change.oldPrice)} to{' '}
                        <strong>{formatIDR(change.newPrice)}</strong>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={handleAcceptAllPriceChanges}
                    className="mt-3 min-h-11 w-full rounded-full bg-primary px-4 py-2 text-[11px] font-medium uppercase tracking-[0.08em] text-on-primary hover:bg-secondary"
                  >
                    Accept Updated Prices
                  </button>
                </div>
              ) : null}

              {checkoutError && !hasPriceConflict ? (
                <p
                  role="alert"
                  className="rounded-xl border border-error/40 bg-surface-container-lowest px-4 py-3 text-[13px] text-error"
                >
                  {checkoutError}
                </p>
              ) : null}

              <button
                type="button"
                disabled={
                  placeOrderMutation.isPending ||
                  !activeAddressId ||
                  hasPriceConflict
                }
                onClick={handlePlaceOrder}
                className="press-scale inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[13px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-40"
              >
                <span>
                  {placeOrderMutation.isPending
                    ? 'Creating Order...'
                    : `Place Order · ${formatIDR(total)}`}
                </span>
              </button>
            </aside>
          </div>
        )}
      </main>

      <ToastContainer />
    </div>
  );
}
