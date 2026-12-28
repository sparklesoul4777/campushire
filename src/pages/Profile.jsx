import { useEffect, useMemo, useState } from 'react'
import ResumeLibrary from '../components/ResumeLibrary'

import {
  UserRound,
  Mail,
  Phone,
  GraduationCap,
  Award,
  Plus,
  X,
  Save,
  LoaderCircle,
  BriefcaseBusiness,
  CheckCircle2,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

const initialForm = {
  full_name: '',
  email: '',
  phone: '',
  department: '',
  cgpa: '',
  skills: [],
}

const departments = [
  'Computer Science and Engineering',
  'Information Technology',
  'Electronics and Communication Engineering',
  'Electrical and Electronics Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence and Data Science',
  'Other',
]

export default function Profile() {
  const { user } = useAuth()

  const [form, setForm] = useState(initialForm)
  const [skillInput, setSkillInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    async function loadProfile() {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, email, phone, department, cgpa, skills')
        .eq('id', user.id)
        .maybeSingle()

      if (error) {
        setError(error.message)
      } else if (data) {
        setForm({
          full_name: data.full_name || '',
          email: data.email || user.email || '',
          phone: data.phone || '',
          department: data.department || '',
          cgpa: data.cgpa ?? '',
          skills: data.skills || [],
        })
      } else {
        setForm(current => ({
          ...current,
          email: user.email || '',
        }))
      }

      setLoading(false)
    }

    loadProfile()
  }, [user])

  const completion = useMemo(() => {
    const fields = [
      form.full_name.trim(),
      form.email.trim(),
      form.phone.trim(),
      form.department,
      form.cgpa !== '' && form.cgpa !== null,
      form.skills.length > 0,
    ]

    return Math.round(
      (fields.filter(Boolean).length / fields.length) * 100
    )
  }, [form])

  const updateField = (field, value) => {
    setForm(current => ({
      ...current,
      [field]: value,
    }))

    setMessage('')
    setError('')
  }

  const addSkill = () => {
    const skill = skillInput.trim()

    if (!skill) return

    const exists = form.skills.some(
      item => item.toLowerCase() === skill.toLowerCase()
    )

    if (exists) {
      setError('This skill has already been added.')
      return
    }

    updateField('skills', [...form.skills, skill])
    setSkillInput('')
  }

  const removeSkill = skill => {
    updateField(
      'skills',
      form.skills.filter(item => item !== skill)
    )
  }

  const handleSubmit = async event => {
    event.preventDefault()

    setMessage('')
    setError('')

    if (!form.full_name.trim()) {
      setError('Please enter your full name.')
      return
    }

    if (form.phone && !/^[0-9]{10}$/.test(form.phone)) {
      setError('Please enter a valid 10-digit phone number.')
      return
    }

    if (
      form.cgpa !== '' &&
      (
        !Number.isFinite(Number(form.cgpa)) ||
        Number(form.cgpa) < 0 ||
        Number(form.cgpa) > 10
      )
    ) {
      setError('CGPA must be between 0 and 10.')
      return
    }

    if (!user) {
      setError('Please log in again to update your profile.')
      return
    }

    setSaving(true)

    const { error: saveError } = await supabase
      .from('profiles')
      .update({
        full_name: form.full_name.trim(),
        phone: form.phone.trim() || null,
        department: form.department || null,
        cgpa: form.cgpa === '' ? null : Number(form.cgpa),
        skills: form.skills,
      })
      .eq('id', user.id)

    setSaving(false)

    if (saveError) {
      setError(saveError.message)
    } else {
      setMessage('Your profile has been updated successfully!')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle
          className="animate-spin text-blue-600"
          size={32}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-7">

      {/* Page heading */}
      <div>
        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
          STUDENT WORKSPACE / PROFILE
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
          My Profile
        </h1>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Manage your personal and academic information.
        </p>
      </div>

      {/* Profile overview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#172235]">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">

          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-100 text-2xl font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
            {form.full_name
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map(word => word[0])
              .join('')
              .toUpperCase() || <UserRound size={32} />}
          </div>

          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {form.full_name || 'Your Name'}
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {form.email}
            </p>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
              <GraduationCap size={14} />
              Student Account
            </div>
          </div>

          <div className="min-w-40">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Profile strength
              </span>

              <span className="font-bold text-blue-600">
                {completion}%
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Personal information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#172235]">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10">
              <UserRound size={20} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                Personal Information
              </h2>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your basic contact details
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Full Name" icon={<UserRound size={16} />}>
              <input
                value={form.full_name}
                onChange={e => updateField('full_name', e.target.value)}
                placeholder="Enter your full name"
                className="profile-input"
              />
            </FormField>

            <FormField label="Email Address" icon={<Mail size={16} />}>
              <input
                type="email"
                value={form.email}
                disabled
                className="profile-input cursor-not-allowed opacity-60"
              />
            </FormField>

            <FormField label="Phone Number" icon={<Phone size={16} />}>
              <input
                type="tel"
                maxLength={10}
                value={form.phone}
                onChange={e =>
                  updateField(
                    'phone',
                    e.target.value.replace(/\D/g, '')
                  )
                }
                placeholder="10-digit mobile number"
                className="profile-input"
              />
            </FormField>
          </div>
        </section>

        {/* Academic information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#172235]">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-purple-50 p-3 text-purple-600 dark:bg-purple-500/10">
              <GraduationCap size={20} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                Academic Information
              </h2>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your educational qualifications
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Department"
              icon={<BriefcaseBusiness size={16} />}
            >
              <select
                value={form.department}
                onChange={e =>
                  updateField('department', e.target.value)
                }
                className="profile-input"
              >
                <option value="">Select department</option>

                {departments.map(department => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="CGPA" icon={<Award size={16} />}>
              <input
                type="number"
                min="0"
                max="10"
                step="0.01"
                value={form.cgpa}
                onChange={e => updateField('cgpa', e.target.value)}
                placeholder="Example: 7.91"
                className="profile-input"
              />
            </FormField>
          </div>
        </section>

        {/* Technical skills */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#172235]">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-500/10">
              <Award size={20} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                Technical Skills
              </h2>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add skills that represent your strengths
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={skillInput}
              onChange={e => setSkillInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addSkill()
                }
              }}
              placeholder="Example: Java, React, SQL"
              className="profile-input flex-1"
            />

            <button
              type="button"
              onClick={addSkill}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus size={17} />
              Add Skill
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {form.skills.map(skill => (
              <span
                key={skill}
                className="inline-flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300"
              >
                {skill}

                <button
                  type="button"
                  onClick={() => removeSkill(skill)}
                  aria-label={`Remove ${skill}`}
                  className="text-blue-500 hover:text-red-500"
                >
                  <X size={14} />
                </button>
              </span>
            ))}

            {form.skills.length === 0 && (
              <p className="text-sm text-slate-400">
                No skills added yet.
              </p>
            )}
          </div>
        </section>

        {/* Resume Library */}
        <ResumeLibrary />

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
          >
            <CheckCircle2 size={18} />
            {message}
          </div>
        )}

        {/* Save changes */}
        <div className="flex justify-end pb-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}

            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}

function FormField({ label, icon, children }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
        <span className="text-slate-400">{icon}</span>
        {label}
      </span>

      {children}
    </label>
  )
}