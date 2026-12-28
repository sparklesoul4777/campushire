import { useEffect, useState } from 'react'
import {
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  ShieldCheck,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react'

import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function RecruiterSettings() {
  const { user, profile, logout } = useAuth()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [showPassword, setShowPassword] = useState(false)

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
  })

  const [passwordForm, setPasswordForm] = useState({
    newPassword: '',
    confirmPassword: '',
  })

  useEffect(() => {
    loadProfile()
  }, [user])

  async function loadProfile() {
    if (!user) return

    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('profiles')
      .select('full_name, phone, email, role')
      .eq('id', user.id)
      .maybeSingle()

    if (error) {
      setError(error.message)
    } else {
      setForm({
        full_name: data?.full_name || '',
        phone: data?.phone || '',
      })
    }

    setLoading(false)
  }

  function handleChange(e) {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function saveProfile(e) {
    e.preventDefault()

    setSaving(true)
    setError('')
    setMessage('')

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
      })
      .eq('id', user.id)

    if (error) {
      setError(error.message)
    } else {
      setMessage('Profile details updated successfully.')
    }

    setSaving(false)
  }

  async function updatePassword(e) {
    e.preventDefault()

    setError('')
    setMessage('')

    if (passwordForm.newPassword.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setPasswordSaving(true)

    const { error } = await supabase.auth.updateUser({
      password: passwordForm.newPassword,
    })

    if (error) {
      setError(error.message)
    } else {
      setMessage('Password updated successfully.')

      setPasswordForm({
        newPassword: '',
        confirmPassword: '',
      })
    }

    setPasswordSaving(false)
  }

  async function refreshProfile() {
    await loadProfile()
    setMessage('Profile information refreshed.')
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white'

  const cardClass =
    'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900'

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-10">

      {/* PART 2 CONTINUES HERE */}
{/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Account Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage your recruiter profile and account security.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshProfile}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Alerts */}
      {message && (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-400">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Personal information */}
      <section className={cardClass}>
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <UserRound size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Personal Information
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Update your recruiter profile details.
            </p>
          </div>
        </div>

        <form onSubmit={saveProfile} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Full Name
              </label>

              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                required
                maxLength={100}
                placeholder="Enter your full name"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Phone Number
              </label>

              <div className="relative">
                <Phone
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength={20}
                  placeholder="Enter phone number"
                  className={`${inputClass} pl-11`}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Login Email
            </label>

            <div className="relative">
              <Mail
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="email"
                value={user?.email || ''}
                disabled
                className={`${inputClass} cursor-not-allowed pl-11 opacity-70`}
              />
            </div>

            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Your login email is managed by your authentication account.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Changes are saved to your recruiter profile.
            </p>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </section>

      {/* Password security */}
      <section className={cardClass}>
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-purple-50 p-3 text-purple-600 dark:bg-purple-500/10 dark:text-purple-400">
            <LockKeyhole size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Password & Security
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Keep your recruiter account secure.
            </p>
          </div>
        </div>

        <form onSubmit={updatePassword} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              New Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm((previous) => ({
                    ...previous,
                    newPassword: e.target.value,
                  }))
                }
                minLength={8}
                required
                autoComplete="new-password"
                placeholder="Enter new password"
                className={`${inputClass} pr-12`}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Confirm New Password
            </label>

            <input
              type={showPassword ? 'text' : 'password'}
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm((previous) => ({
                  ...previous,
                  confirmPassword: e.target.value,
                }))
              }
              required
              autoComplete="new-password"
              placeholder="Confirm your new password"
              className={inputClass}
            />
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-5 dark:border-slate-800">
            <button
              type="submit"
              disabled={passwordSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {passwordSaving ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <LockKeyhole size={17} />
              )}
              {passwordSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Account information */}
      <section className={cardClass}>
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <ShieldCheck size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Account Information
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your CampusHire account details.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Account Type
            </span>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
              {profile?.role || 'Recruiter'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Account Email
            </span>
            <span className="max-w-[60%] truncate text-sm font-medium text-slate-800 dark:text-slate-200">
              {user?.email || 'Not available'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              User ID
            </span>
            <span className="max-w-[60%] truncate font-mono text-xs text-slate-500 dark:text-slate-400">
              {user?.id || 'Not available'}
            </span>
          </div>
        </div>
      </section>

      {/* Sign out */}
      <section className="rounded-2xl border border-red-200 bg-red-50/50 p-6 dark:border-red-900/50 dark:bg-red-950/10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Sign out of CampusHire
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Sign out of your recruiter account on this device.
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-red-300 px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            Sign Out
          </button>
        </div>
      </section>
    </div>
  )
}