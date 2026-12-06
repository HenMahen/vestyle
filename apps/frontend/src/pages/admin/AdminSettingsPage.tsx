import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ApiClientError } from '@/services/api-client';
import { changeMyPassword, updateMyProfile } from '@/services/auth.service';
import {
  fetchAdminSettings,
  updateAdminSettings,
} from '@/services/dashboard.service';
import { useAuthStore } from '@/stores/auth.store';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function AdminSettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordErr, setPasswordErr] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ['admin-store-settings'],
    queryFn: fetchAdminSettings,
  });

  const [storeName, setStoreName] = useState('VESTYLE');
  const [currency, setCurrency] = useState('IDR');
  const [flatShippingFee, setFlatShippingFee] = useState('15000');
  const [supportContact, setSupportContact] = useState('');
  const [dispatchAddress, setDispatchAddress] = useState('');
  const [storeMsg, setStoreMsg] = useState<string | null>(null);
  const [storeErr, setStoreErr] = useState<string | null>(null);

  useEffect(() => {
    if (!settingsQuery.data) return;
    setStoreName(settingsQuery.data.storeName);
    setCurrency(settingsQuery.data.currency);
    setFlatShippingFee(String(settingsQuery.data.flatShippingFee));
    setSupportContact(settingsQuery.data.supportContact ?? '');
    setDispatchAddress(settingsQuery.data.dispatchAddress ?? '');
  }, [settingsQuery.data]);

  const storeSettingsMutation = useMutation({
    mutationFn: updateAdminSettings,
    onSuccess: () => {
      setStoreErr(null);
      setStoreMsg('Store information saved.');
      void queryClient.invalidateQueries({
        queryKey: ['admin-store-settings'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['public-store-settings'],
      });
    },
    onError: (error) => {
      setStoreMsg(null);
      setStoreErr(
        error instanceof ApiClientError
          ? error.errors?.[0]?.message || error.message
          : 'Unable to save store settings.',
      );
    },
  });

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);

    if (name.trim().length < 2) {
      setProfileErr('Full name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateMyProfile({
        name: name.trim(),
        email: email.trim(),
      });
      setUser(updated);
      setProfileMsg('Admin profile updated.');
    } catch (error) {
      setProfileErr(
        error instanceof ApiClientError
          ? error.errors?.[0]?.message || error.message
          : 'Unable to update admin profile.',
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMsg(null);
    setPasswordErr(null);

    if (newPassword.length < 8) {
      setPasswordErr('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordErr('Password confirmation does not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const msg = await changeMyPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg(msg);
    } catch (error) {
      setPasswordErr(
        error instanceof ApiClientError
          ? error.errors?.[0]?.message || error.message
          : 'Unable to change password.',
      );
    } finally {
      setSavingPassword(false);
    }
  }

  function handleSaveStoreSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStoreMsg(null);
    setStoreErr(null);

    const parsedFee = Number(flatShippingFee);
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      setStoreErr('Flat shipping rate must be a non-negative IDR number.');
      return;
    }

    storeSettingsMutation.mutate({
      storeName: storeName.trim() || 'VESTYLE',
      currency: currency.trim() || 'IDR',
      flatShippingFee: parsedFee,
      supportContact: supportContact.trim(),
      dispatchAddress: dispatchAddress.trim(),
    });
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 p-4 md:p-8">
      {/* Top Header matching docs/design-reference/admin/admin-setting-UI.html */}
      <header className="border-b border-outline pb-6">
        <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
          Console Preferences
        </span>
        <h1 className="mt-1 font-headline text-[32px] font-medium leading-[1.15] text-on-surface md:text-[36px]">
          Admin Settings
        </h1>
      </header>

      {/* Balanced 6/6 Grid matching admin-setting-UI.html */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Column: Admin Profile & Change Password */}
        <div className="flex flex-col gap-6 lg:col-span-6">
          <section
            aria-labelledby="admin-profile-heading"
            className="flex flex-col gap-5 border border-outline bg-surface-container-lowest p-6 md:p-8"
          >
            <div className="flex items-center justify-between gap-4 border-b border-outline pb-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-secondary font-headline text-[22px] text-on-secondary">
                  {getInitials(user?.name || 'AD')}
                </div>
                <div>
                  <h2
                    id="admin-profile-heading"
                    className="font-headline text-[28px] font-medium leading-[1.15] text-on-surface"
                  >
                    Admin Profile
                  </h2>
                  <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-primary">
                    Store Administrator
                  </span>
                </div>
              </div>
              {profileMsg ? (
                <span role="status" className="text-[13px] text-primary">
                  {profileMsg}
                </span>
              ) : null}
            </div>

            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="flex flex-col gap-4"
            >
              {profileErr ? (
                <p
                  role="alert"
                  className="border border-error bg-surface px-4 py-2.5 text-[13px] text-error"
                >
                  {profileErr}
                </p>
              ) : null}

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="admin-profile-name"
                  className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                >
                  Full Name
                </label>
                <input
                  id="admin-profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="admin-profile-email"
                  className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                >
                  Admin Email
                </label>
                <input
                  id="admin-profile-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                  Role
                </span>
                <input
                  type="text"
                  readOnly
                  value={`${user?.role ?? 'ADMIN'} · Operations & Inventory`}
                  className="min-h-11 border border-outline bg-surface px-4 py-2 text-[14px] text-on-surface-variant"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex min-h-11 items-center justify-center self-start bg-primary px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Admin Profile'}
              </button>
            </form>
          </section>

          <section
            aria-labelledby="admin-pw-heading"
            className="flex flex-col gap-5 border border-outline bg-surface-container-lowest p-6 md:p-8"
          >
            <div className="flex items-center justify-between gap-4 border-b border-outline pb-4">
              <h2
                id="admin-pw-heading"
                className="font-headline text-[28px] font-medium text-on-surface"
              >
                Change Password
              </h2>
              {passwordMsg ? (
                <span role="status" className="text-[13px] text-primary">
                  {passwordMsg}
                </span>
              ) : null}
            </div>

            <form
              onSubmit={(e) => void handleChangePassword(e)}
              className="flex flex-col gap-4"
            >
              {passwordErr ? (
                <p
                  role="alert"
                  className="border border-error bg-surface px-4 py-2.5 text-[13px] text-error"
                >
                  {passwordErr}
                </p>
              ) : null}

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="admin-current-pw"
                  className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                >
                  Current Password
                </label>
                <input
                  id="admin-current-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="admin-new-pw"
                    className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                  >
                    New Password
                  </label>
                  <input
                    id="admin-new-pw"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 chars"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="admin-confirm-pw"
                    className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-confirm-pw"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex min-h-11 items-center justify-center self-start border border-on-surface bg-secondary px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-secondary transition-colors duration-150 hover:border-primary hover:bg-primary disabled:opacity-50"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </section>
        </div>

        {/* Right Column: Store Information & Admin Session */}
        <div className="flex flex-col gap-6 lg:col-span-6">
          <section
            aria-labelledby="store-info-heading"
            className="flex flex-col gap-5 border border-outline bg-surface-container-lowest p-6 md:p-8"
          >
            <div className="flex items-center justify-between gap-4 border-b border-outline pb-4">
              <h2
                id="store-info-heading"
                className="font-headline text-[28px] font-medium text-on-surface"
              >
                Store Information
              </h2>
              {storeMsg ? (
                <span role="status" className="text-[13px] text-primary">
                  {storeMsg}
                </span>
              ) : null}
            </div>

            {settingsQuery.isLoading ? (
              <p role="status" className="text-[13px] text-on-surface-variant">
                Loading store settings...
              </p>
            ) : (
              <form
                onSubmit={handleSaveStoreSettings}
                className="flex flex-col gap-4"
              >
                {storeErr ? (
                  <p
                    role="alert"
                    className="border border-error bg-surface px-4 py-2.5 text-[13px] text-error"
                  >
                    {storeErr}
                  </p>
                ) : null}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="store-name"
                      className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                    >
                      Store Name
                    </label>
                    <input
                      id="store-name"
                      type="text"
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="store-currency"
                      className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                    >
                      Primary Currency
                    </label>
                    <input
                      id="store-currency"
                      type="text"
                      required
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="store-shipping"
                    className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                  >
                    Flat Shipping Rate (IDR)
                  </label>
                  <input
                    id="store-shipping"
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={flatShippingFee}
                    onChange={(e) => setFlatShippingFee(e.target.value)}
                    className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] tabular-nums text-on-surface focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="store-support"
                    className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                  >
                    Support Email &amp; WhatsApp
                  </label>
                  <input
                    id="store-support"
                    type="text"
                    value={supportContact}
                    onChange={(e) => setSupportContact(e.target.value)}
                    placeholder="support@vestyle.local · +62 21-555-0198"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="store-dispatch"
                    className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                  >
                    Flagship &amp; Dispatch Address
                  </label>
                  <textarea
                    id="store-dispatch"
                    rows={2}
                    value={dispatchAddress}
                    onChange={(e) => setDispatchAddress(e.target.value)}
                    placeholder="Central fulfillment hub address"
                    className="border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                  />
                </div>

                <button
                  type="submit"
                  disabled={storeSettingsMutation.isPending}
                  className="inline-flex min-h-11 items-center justify-center self-start bg-primary px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
                >
                  {storeSettingsMutation.isPending
                    ? 'Saving...'
                    : 'Save Store Information'}
                </button>
              </form>
            )}
          </section>

          <section
            aria-labelledby="admin-logout-heading"
            className="flex flex-col justify-between gap-4 border border-outline bg-surface-container-lowest p-6 sm:flex-row sm:items-center md:p-8"
          >
            <div className="flex flex-col gap-1">
              <h2
                id="admin-logout-heading"
                className="font-headline text-[28px] font-medium text-on-surface"
              >
                Admin Session
              </h2>
              <p className="text-[14px] text-on-surface-variant">
                Logged in as{' '}
                <span className="text-on-surface">{user?.email}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 border border-error bg-surface-container-lowest px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-error transition-colors duration-150 hover:bg-error hover:text-on-error"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                logout
              </span>
              <span>Logout</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
