import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AddressBookSection } from '@/features/addresses/components/AddressBookSection';
import { ApiClientError } from '@/services/api-client';
import { changeMyPassword, updateMyProfile } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function AccountPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  if (!user) {
    return null;
  }

  function startEditingProfile() {
    if (!user) return;
    setName(user.name);
    setEmail(user.email);
    setPhoneNumber(user.phoneNumber ?? '');
    setProfileError(null);
    setProfileMessage(null);
    setIsEditingProfile(true);
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileMessage(null);

    if (name.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await updateMyProfile({
        name: name.trim(),
        email: email.trim(),
        ...(phoneNumber.trim() ? { phoneNumber: phoneNumber.trim() } : {}),
      });
      setUser(updated);
      setIsEditingProfile(false);
      setProfileMessage('Profile details updated.');
    } catch (error) {
      if (error instanceof ApiClientError) {
        setProfileError(error.errors?.[0]?.message || error.message);
      } else {
        setProfileError('Unable to save profile changes.');
      }
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordMessage(null);

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setIsSavingPassword(true);
    try {
      const message = await changeMyPassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMessage(message);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setPasswordError(error.errors?.[0]?.message || error.message);
      } else {
        setPasswordError('Unable to update password.');
      }
    } finally {
      setIsSavingPassword(false);
    }
  }

  async function handleSignOut() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 py-10 sm:px-8 lg:px-12 lg:py-14">
      {/* Page Heading & Account Sub-Navigation matching myaccount-UI.html */}
      <header className="flex flex-col justify-between gap-6 border-b border-outline pb-6 md:flex-row md:items-end">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium uppercase tracking-[1.2px] text-primary">
            Private Client
          </span>
          <h1 className="font-display text-[36px] font-normal leading-[1.1] text-on-surface md:text-[52px]">
            My Account &amp; Profile
          </h1>
          <p className="max-w-prose text-[14px] leading-[1.6] text-on-surface-variant">
            Manage your personal profile, security credentials, and Indonesian
            delivery addresses for VESTYLE.
          </p>
        </div>

        {user.role === 'CUSTOMER' ? (
          <nav
            aria-label="Account sections"
            className="flex flex-wrap items-center gap-2"
          >
            <Link
              to="/orders"
              className="inline-flex min-h-11 items-center border border-outline bg-surface-container-lowest px-5 py-2 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface transition-colors duration-150 hover:border-on-surface"
            >
              My Orders
            </Link>
            <span
              aria-current="page"
              className="inline-flex min-h-11 items-center border border-primary bg-primary px-5 py-2 text-[11px] font-medium uppercase tracking-[1.1px] text-on-primary"
            >
              My Account / Profile
            </span>
          </nav>
        ) : null}
      </header>

      {/* Balanced 6/6 Two-Column Grid matching myaccount-UI.html */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Column: Personal Information & Change Password */}
        <div className="flex flex-col gap-6 lg:col-span-6">
          <section
            aria-labelledby="personal-info-heading"
            className="flex flex-col gap-6 border border-outline bg-surface-container-lowest p-6 md:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-outline pb-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-secondary font-headline text-[22px] text-on-secondary">
                  {getInitials(user.name)}
                </div>
                <div className="flex flex-col">
                  <h2
                    id="personal-info-heading"
                    className="font-headline text-[28px] font-medium leading-[1.15] text-on-surface"
                  >
                    Personal Information
                  </h2>
                  <span className="text-[11px] font-medium uppercase tracking-[1.1px] text-primary">
                    VESTYLE {user.role === 'ADMIN' ? 'Administrator' : 'Member'}
                  </span>
                </div>
              </div>

              {!isEditingProfile ? (
                <button
                  type="button"
                  onClick={startEditingProfile}
                  className="min-h-10 shrink-0 border border-on-surface bg-surface-container-lowest px-4 py-1.5 text-[11px] font-medium uppercase tracking-[1.1px] text-on-surface transition-colors duration-150 hover:bg-secondary hover:text-on-secondary"
                >
                  Edit Profile
                </button>
              ) : null}
            </div>

            {profileMessage ? (
              <div
                role="status"
                className="bg-primary-container px-4 py-2.5 text-[13px] text-on-primary-container"
              >
                {profileMessage}
              </div>
            ) : null}

            {profileError ? (
              <div
                role="alert"
                className="border border-error bg-surface px-4 py-2.5 text-[13px] text-error"
              >
                {profileError}
              </div>
            ) : null}

            {!isEditingProfile ? (
              <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <dt className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                    Full Name
                  </dt>
                  <dd className="text-[16px] text-on-surface">{user.name}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                    Email Address
                  </dt>
                  <dd className="break-all text-[16px] text-on-surface">
                    {user.email}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                    Phone Number
                  </dt>
                  <dd className="text-[16px] tabular-nums text-on-surface">
                    {user.phoneNumber || 'Not provided'}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant">
                    Account Role
                  </dt>
                  <dd className="text-[16px] uppercase text-on-surface">
                    {user.role}
                  </dd>
                </div>
              </dl>
            ) : (
              <form
                onSubmit={(e) => void handleProfileSubmit(e)}
                className="flex flex-col gap-4"
                noValidate
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="profile-name"
                      className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                    >
                      Full Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="profile-email"
                      className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                    >
                      Email Address
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <label
                      htmlFor="profile-phone"
                      className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                    >
                      Phone Number
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+62 812 0000 0000"
                      className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] tabular-nums text-on-surface focus:border-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="inline-flex min-h-11 items-center justify-center bg-primary px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-primary transition-colors duration-150 hover:bg-secondary disabled:opacity-50"
                  >
                    {isSavingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="inline-flex min-h-11 items-center justify-center border border-outline bg-surface-container-lowest px-5 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface transition-colors duration-150 hover:border-on-surface"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>

          <section
            aria-labelledby="change-password-heading"
            className="flex flex-col gap-6 border border-outline bg-surface-container-lowest p-6 md:p-8"
          >
            <div className="border-b border-outline pb-4">
              <h2
                id="change-password-heading"
                className="font-headline text-[28px] font-medium text-on-surface"
              >
                Change Password
              </h2>
              <p className="mt-1 text-[14px] text-on-surface-variant">
                Use at least 8 characters with a mix of letters and numerals.
              </p>
            </div>

            <form
              onSubmit={(e) => void handlePasswordSubmit(e)}
              className="flex flex-col gap-4"
              noValidate
            >
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="current-password"
                  className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                >
                  Current Password
                </label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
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
                    htmlFor="new-password"
                    className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                  >
                    New Password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="confirm-new-password"
                    className="text-[11px] font-medium uppercase tracking-[1px] text-on-surface-variant"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="min-h-11 border border-outline bg-surface-container-lowest px-4 py-2 text-[14px] text-on-surface focus:border-primary"
                  />
                </div>
              </div>

              {passwordError ? (
                <div
                  role="alert"
                  className="border border-error bg-surface px-4 py-2.5 text-[13px] text-error"
                >
                  {passwordError}
                </div>
              ) : null}

              {passwordMessage ? (
                <div
                  role="status"
                  className="bg-primary-container px-4 py-2.5 text-[13px] text-on-primary-container"
                >
                  {passwordMessage}
                </div>
              ) : null}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  className="inline-flex min-h-11 items-center justify-center border border-on-surface bg-secondary px-6 py-2 text-[12px] font-medium uppercase tracking-[0.08em] text-on-secondary transition-colors duration-150 hover:border-primary hover:bg-primary disabled:opacity-50"
                >
                  {isSavingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Column: Manage Shipping Addresses & Session Sign Out */}
        <div className="flex flex-col gap-6 lg:col-span-6">
          {user.role === 'CUSTOMER' ? <AddressBookSection /> : null}

          <section
            aria-labelledby="session-heading"
            className="flex flex-col justify-between gap-4 border border-outline bg-surface-container-lowest p-6 sm:flex-row sm:items-center md:p-8"
          >
            <div className="flex flex-col gap-1">
              <h2
                id="session-heading"
                className="font-headline text-[28px] font-medium text-on-surface"
              >
                Session &amp; Sign Out
              </h2>
              <p className="text-[14px] text-on-surface-variant">
                Signed in as{' '}
                <span className="text-on-surface">{user.email}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleSignOut()}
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
