import { useEffect, useState } from 'react'
import {
  Settings,
  Building2,
  GraduationCap,
  ShieldCheck,
  UserRound,
  Save,
  Plus,
  X,
  LockKeyhole,
  LogOut,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

const defaultSettings = {
  college_name: 'CampusHire',
  portal_description: '',
  academic_year: '2026-2027',
  departments: [
    'CSE',
    'IT',
    'ECE',
    'EEE',
    'MECH',
    'CIVIL',
    'AI & DS',
    'AI & ML',
  ],
  minimum_cgpa: 6,
  allow_student_registration: true,
  allow_recruiter_registration: true,
}

const sections = [
  { id: 'institution', label: 'Institution', icon: Building2 },
  { id: 'departments', label: 'Departments', icon: GraduationCap },
  { id: 'placement', label: 'Placement Rules', icon: Settings },
  { id: 'security', label: 'Security', icon: ShieldCheck },
]

export default function AdminSettings() {
  const { user, profile, logout } = useAuth()

  const [activeSection, setActiveSection] = useState('institution')
  const [settings, setSettings] = useState(defaultSettings)
  const [settingsId, setSettingsId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [newDepartment, setNewDepartment] = useState('')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  async function loadSettings() {
    setLoading(true)
    setError('')

    const { data, error: fetchError } = await supabase
      .from('platform_settings')
      .select('*')
      .limit(1)
      .maybeSingle()

    if (fetchError) {
      setError(fetchError.message)
      setLoading(false)
      return
    }

    if (data) {
      setSettingsId(data.id)

      setSettings({
        college_name: data.college_name ?? 'CampusHire',
        portal_description: data.portal_description ?? '',
        academic_year: data.academic_year ?? '2026-2027',
        departments: data.departments ?? [],
        minimum_cgpa: data.minimum_cgpa ?? 6,
        allow_student_registration:
          data.allow_student_registration ?? true,
        allow_recruiter_registration:
          data.allow_recruiter_registration ?? true,
      })
    }

    setLoading(false)
  }

  function updateSetting(field, value) {
    setSettings(previous => ({
      ...previous,
      [field]: value,
    }))
  }

  async function saveSettings() {
    setSaving(true)
    setMessage('')
    setError('')

    if (!settings.college_name.trim()) {
      setError('College name is required.')
      setSaving(false)
      return
    }

    if (
      Number(settings.minimum_cgpa) < 0 ||
      Number(settings.minimum_cgpa) > 10
    ) {
      setError('Minimum CGPA must be between 0 and 10.')
      setSaving(false)
      return
    }

    const payload = {
      ...settings,
      minimum_cgpa: Number(settings.minimum_cgpa),
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    }

    let result

    if (settingsId) {
      result = await supabase
        .from('platform_settings')
        .update(payload)
        .eq('id', settingsId)
    } else {
      result = await supabase
        .from('platform_settings')
        .insert([payload])
        .select()
        .single()

      if (result.data) {
        setSettingsId(result.data.id)
      }
    }

    if (result.error) {
      setError(result.error.message)
    } else {
      setMessage('Settings saved successfully!')
    }

    setSaving(false)
  }

  function addDepartment() {
    const department = newDepartment.trim()

    if (!department) return

    const exists = settings.departments.some(
      item => item.toLowerCase() === department.toLowerCase()
    )

    if (exists) {
      setError('This department already exists.')
      return
    }

    updateSetting('departments', [
      ...settings.departments,
      department,
    ])

    setNewDepartment('')
    setError('')
  }

  function removeDepartment(department) {
    updateSetting(
      'departments',
      settings.departments.filter(item => item !== department)
    )
  }

  async function changePassword(event) {
    event.preventDefault()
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

    setChangingPassword(true)

    const { error: passwordError } =
      await supabase.auth.updateUser({
        password,
      })

    if (passwordError) {
      setError(passwordError.message)
    } else {
      setMessage('Password updated successfully!')
      setPassword('')
      setConfirmPassword('')
    }

    setChangingPassword(false)
  }

  async function handleLogout() {
    try {
      await logout()
      window.location.assign('/login')
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <LoaderCircle
            className="animate-spin text-blue-600"
            size={32}
          />
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="mx-auto max-w-6xl space-y-7">

        {/* Page Header */}
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Settings size={16} />
            Administration / Settings
          </div>

          <h1 className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
            Platform Settings
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Manage your institution, placement rules and account security.
          </p>
        </div>

        {/* Messages */}
        {message && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <CheckCircle2 size={18} />
            {message}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* Admin Profile */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-[#172235]">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
              <UserRound size={26} />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-slate-900 dark:text-white">
                {profile?.full_name || 'Administrator'}
              </h2>
              <p className="break-all text-sm text-slate-500 dark:text-slate-400">
                {user?.email}
              </p>
            </div>

            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
              Administrator
            </span>
          </div>
        </div>

        {/* Settings Layout */}
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">

          {/* Navigation */}
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-[#172235]">
            <p className="px-3 pb-3 pt-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Settings Menu
            </p>

            <div className="space-y-1">
              {sections.map(section => {
                const Icon = section.icon
                const active = activeSection === section.id

                return (
                  <button
                    key={section.id}
                    onClick={() => {
                      setActiveSection(section.id)
                      setMessage('')
                      setError('')
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon size={18} />
                    {section.label}
                  </button>
                )
              })}
            </div>
          </aside>

          {/* Settings Content */}
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-[#172235]">

            {/* Institution */}
            {activeSection === 'institution' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Institution Information
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Configure your college and placement portal details.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                    College / Institution Name
                  </label>
                  <input
                    value={settings.college_name}
                    onChange={e => updateSetting('college_name', e.target.value)}
                    className="profile-input"
                    placeholder="Enter college name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Portal Description
                  </label>
                  <textarea
                    value={settings.portal_description}
                    onChange={e => updateSetting('portal_description', e.target.value)}
                    className="profile-input min-h-28"
                    placeholder="Describe your placement portal..."
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Academic Year
                  </label>
                  <input
                    value={settings.academic_year}
                    onChange={e => updateSetting('academic_year', e.target.value)}
                    className="profile-input"
                    placeholder="2026-2027"
                  />
                </div>
              </div>
            )}

            {/* Departments */}
            {activeSection === 'departments' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Department Management
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Add or remove departments available in CampusHire.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    value={newDepartment}
                    onChange={e => setNewDepartment(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') addDepartment()
                    }}
                    className="profile-input flex-1"
                    placeholder="Enter department name"
                  />

                  <button
                    onClick={addDepartment}
                    className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <Plus size={18} />
                    Add Department
                  </button>
                </div>

                <div className="space-y-3">
                  {settings.departments.map(department => (
                    <div
                      key={department}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/30">
                          <GraduationCap size={20} />
                        </div>

                        <span className="text-sm font-semibold text-slate-800 dark:text-white">
                          {department}
                        </span>
                      </div>

                      <button
                        onClick={() => removeDepartment(department)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Remove department"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {/* Placement Rules */}
            {activeSection === 'placement' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Placement Configuration
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Configure platform-wide eligibility and registration preferences.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Minimum CGPA Requirement
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.01"
                    value={settings.minimum_cgpa}
                    onChange={e =>
                      updateSetting('minimum_cgpa', e.target.value)
                    }
                    className="profile-input"
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Default minimum CGPA guideline for placement eligibility.
                  </p>
                </div>

                <div className="space-y-4">
                  <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-white">
                        Student Registration
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Allow new students to register.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={settings.allow_student_registration}
                      onChange={e =>
                        updateSetting(
                          'allow_student_registration',
                          e.target.checked
                        )
                      }
                      className="h-5 w-5 accent-blue-600"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-white">
                        Recruiter Registration
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Allow companies to submit recruiter requests.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={settings.allow_recruiter_registration}
                      onChange={e =>
                        updateSetting(
                          'allow_recruiter_registration',
                          e.target.checked
                        )
                      }
                      className="h-5 w-5 accent-blue-600"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Security */}
            {activeSection === 'security' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Account Security
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Update your administrator password and manage your session.
                  </p>
                </div>

                <form onSubmit={changePassword} className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="profile-input"
                      placeholder="Enter new password"
                      required
                      minLength={8}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="profile-input"
                      placeholder="Confirm new password"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    <LockKeyhole size={17} />
                    {changingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </form>

                <div className="border-t border-slate-200 pt-6 dark:border-slate-700">
                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    Sign out
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    End your current administrator session.
                  </p>

                  <button
                    onClick={handleLogout}
                    className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-900/20"
                  >
                    <LogOut size={17} />
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            {/* Save Button */}
            {activeSection !== 'security' && (
              <div className="mt-8 flex justify-end border-t border-slate-200 pt-6 dark:border-slate-700">
                <button
                  onClick={saveSettings}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <Save size={18} />
                  )}
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}

          </div>
        </div>
      </div>
    </AdminLayout>
  )
}