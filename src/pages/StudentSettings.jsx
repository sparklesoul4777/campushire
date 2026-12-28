import { useEffect, useState } from 'react'
import {
  UserRound,
  LockKeyhole,
  Bell,
  Palette,
  LogOut,
  Save,
  Eye,
  EyeOff,
  ShieldCheck,
  LoaderCircle,
  CheckCircle2,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

const sections = [
  { id: 'account', label: 'Account', icon: UserRound },
  { id: 'security', label: 'Security', icon: LockKeyhole },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'preferences', label: 'Preferences', icon: Palette },
]

export default function StudentSettings() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [activeSection, setActiveSection] = useState('account')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [profile, setProfile] = useState({
    full_name: '',
    email: '',
    phone: '',
  })

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [preferences, setPreferences] = useState({
    applicationUpdates: true,
    jobAlerts: true,
    placementAnnouncements: true,
    emailNotifications: true,
  })

  useEffect(() => {
    async function loadSettings() {
      if (!user) {
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, email, phone')
        .eq('id', user.id)
        .maybeSingle()

      if (error) {
        setError(error.message)
      } else {
        setProfile({
          full_name: data?.full_name || '',
          email: data?.email || user.email || '',
          phone: data?.phone || '',
        })
      }

      try {
        const stored = localStorage.getItem(
          `campushire-preferences-${user.id}`
        )

        if (stored) {
          setPreferences(prev => ({
            ...prev,
            ...JSON.parse(stored),
          }))
        }
      } catch {
        console.error('Could not load notification preferences')
      }

      setLoading(false)
    }

    loadSettings()
  }, [user])

  const showMessage = (text) => {
    setMessage(text)
    setError('')
    setTimeout(() => setMessage(''), 3000)
  }

  const saveAccount = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: profile.full_name.trim(),
        phone: profile.phone.trim(),
      })
      .eq('id', user.id)

    setSaving(false)

    if (error) {
      setError(error.message)
    } else {
      showMessage('Account information updated successfully.')
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSaving(true)

    const { error } = await supabase.auth.updateUser({
      password,
    })

    setSaving(false)

    if (error) {
      setError(error.message)
    } else {
      setPassword('')
      setConfirmPassword('')
      showMessage('Password changed successfully.')
    }
  }

  const updatePreference = (key) => {
    const updated = {
      ...preferences,
      [key]: !preferences[key],
    }

    setPreferences(updated)

    try {
      localStorage.setItem(
        `campushire-preferences-${user.id}`,
        JSON.stringify(updated)
      )
      showMessage('Preferences saved.')
    } catch {
      setError('Could not save preferences on this device.')
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to log out.')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  const Toggle = ({ label, description, checked, onChange }) => (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-white">
          {label}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      <button
        type="button"
        onClick={onChange}
        aria-pressed={checked}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            checked ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  )

  const inputClass =
    'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:ring-blue-900'

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <div>
        <p className="text-sm font-medium text-blue-600">
          Student Workspace
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Manage your account, security and preferences.
        </p>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-400">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-1">
            {sections.map(section => {
              const Icon = section.icon

              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                    activeSection === section.id
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400'
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon size={18} />
                  {section.label}
                </button>
              )
            })}
          </div>

          <div className="my-3 border-t border-slate-100 dark:border-slate-800" />

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </aside>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">

          {activeSection === 'account' && (
            <form onSubmit={saveAccount} className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Account Information
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Update your basic account details.
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  required
                  value={profile.full_name}
                  onChange={e => setProfile({
                    ...profile,
                    full_name: e.target.value,
                  })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  disabled
                  value={profile.email}
                  className={`${inputClass} cursor-not-allowed opacity-60`}
                />
                <p className="mt-1 text-xs text-slate-500">
                  Email changes require a separate verification process.
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Phone Number
                </label>
                <input
                  value={profile.phone}
                  onChange={e => setProfile({
                    ...profile,
                    phone: e.target.value,
                  })}
                  placeholder="Enter your phone number"
                  className={inputClass}
                />
              </div>

              <button
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
                Save Changes
              </button>
            </form>
          )}

          {activeSection === 'security' && (
            <form onSubmit={changePassword} className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Security
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Keep your CampusHire account secure.
                </p>
              </div>

              <div className="flex items-center gap-3 rounded-xl bg-blue-50 p-4 dark:bg-blue-950/30">
                <ShieldCheck className="text-blue-600" size={24} />
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  Use a strong password that you do not use on other websites.
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  New Password
                </label>
                <div className="relative">
                  <input
                    required
                    minLength={8}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-5 text-slate-500"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Confirm Password
                </label>
                <input
                  required
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className={inputClass}
                />
              </div>

              <button
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving ? <LoaderCircle size={17} className="animate-spin" /> : <LockKeyhole size={17} />}
                Update Password
              </button>
            </form>
          )}

          {activeSection === 'notifications' && (
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Notification Preferences
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Choose which updates you want to receive.
              </p>

              <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
                <Toggle
                  label="Application Updates"
                  description="Updates when your application status changes."
                  checked={preferences.applicationUpdates}
                  onChange={() => updatePreference('applicationUpdates')}
                />
                <Toggle
                  label="Job Alerts"
                  description="Get notified about new job opportunities."
                  checked={preferences.jobAlerts}
                  onChange={() => updatePreference('jobAlerts')}
                />
                <Toggle
                  label="Placement Announcements"
                  description="Important announcements from your placement cell."
                  checked={preferences.placementAnnouncements}
                  onChange={() => updatePreference('placementAnnouncements')}
                />
                <Toggle
                  label="Email Notifications"
                  description="Your preference for receiving email updates."
                  checked={preferences.emailNotifications}
                  onChange={() => updatePreference('emailNotifications')}
                />
              </div>
            </div>
          )}

          {activeSection === 'preferences' && (
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Appearance
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                CampusHire appearance follows your workspace theme setting.
              </p>

              <div className="mt-6 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <Palette className="text-blue-600" size={22} />
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-white">
                      Workspace Theme
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Use the theme control in the dashboard header to switch between light and dark mode.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </section>
      </div>
    </div>
  )
}