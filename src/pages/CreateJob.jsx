import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BriefcaseBusiness,
  MapPin,
  IndianRupee,
  GraduationCap,
  CalendarDays,
  FileText,
  Building2,
  ArrowLeft,
  LoaderCircle,
  Save,
  Send,
  X,
  CheckCircle2,
} from 'lucide-react'

import RecruiterLayout from '../components/RecruiterLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

const departments = [
  'CSE',
  'IT',
  'ECE',
  'EEE',
  'MECH',
  'CIVIL',
  'AI & DS',
  'AI & ML',
]

const initialForm = {
  title: '',
  description: '',
  job_type: 'full_time',
  location: '',
  salary: '',
  min_cgpa: '',
  eligible_departments: [],
  deadline: '',
}

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-blue-900'

export default function CreateJob() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState(initialForm)
  const [company, setCompany] = useState(null)
  const [loadingCompany, setLoadingCompany] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function loadCompany() {
      if (!user) {
        setLoadingCompany(false)
        return
      }

      const { data, error } = await supabase
        .from('companies')
        .select('id, name')
        .eq('recruiter_id', user.id)
        .maybeSingle()

      if (error) {
        setError(error.message)
      } else {
        setCompany(data)
      }

      setLoadingCompany(false)
    }

    loadCompany()
  }, [user])

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const toggleDepartment = (department) => {
    setForm((previous) => {
      const selected = previous.eligible_departments

      return {
        ...previous,
        eligible_departments: selected.includes(department)
          ? selected.filter((item) => item !== department)
          : [...selected, department],
      }
    })
  }

  const validateForm = () => {
    if (!form.title.trim()) return 'Please enter a job title.'
    if (!form.description.trim()) return 'Please enter a job description.'
    if (!form.location.trim()) return 'Please enter the job location.'

    if (form.salary !== '' && Number(form.salary) < 0) {
      return 'Salary cannot be negative.'
    }

    if (
      form.min_cgpa !== '' &&
      (Number(form.min_cgpa) < 0 || Number(form.min_cgpa) > 10)
    ) {
      return 'Minimum CGPA must be between 0 and 10.'
    }

    if (form.deadline) {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const deadline = new Date(`${form.deadline}T00:00:00`)

      if (deadline < today) {
        return 'Application deadline cannot be in the past.'
      }
    }

    if (form.eligible_departments.length === 0) {
      return 'Please select at least one eligible department.'
    }

    return ''
  }

  const submitJob = async (status) => {
    setError('')
    setSuccess('')

    if (!user) {
      setError('Please log in again.')
      return
    }

    if (!company) {
      setError('Please complete your company profile before posting a job.')
      return
    }

    const validationError = validateForm()

    if (validationError) {
      setError(validationError)
      return
    }

    setSaving(true)

    const jobData = {
      recruiter_id: user.id,
      company_id: company.id,
      title: form.title.trim(),
      description: form.description.trim(),
      job_type: form.job_type,
      location: form.location.trim(),
      salary: form.salary === '' ? null : Number(form.salary),
      min_cgpa: form.min_cgpa === '' ? null : Number(form.min_cgpa),
      eligible_departments: form.eligible_departments,
      deadline: form.deadline || null,
      status,
    }

    const { data, error } = await supabase
      .from('jobs')
      .insert([jobData])
      .select()
      .single()

    setSaving(false)

    if (error) {
      console.error('Job creation error:', error)
      setError(error.message)
      return
    }

    setSuccess(
      status === 'published'
        ? 'Your job has been published successfully!'
        : 'Your job has been saved as a draft!'
    )

    setTimeout(() => {
      navigate('/recruiter/jobs', { replace: true })
    }, 1200)
  }
  return (
    <RecruiterLayout>
      <div className="mx-auto max-w-5xl space-y-7">

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <button
              onClick={() => navigate('/recruiter/jobs')}
              className="mb-3 flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
            >
              <ArrowLeft size={17} />
              Back to My Jobs
            </button>

            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Create Job Posting
            </h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Create an opportunity for eligible students.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
            <Building2 size={19} className="text-blue-600" />
            <span className="text-sm font-semibold text-slate-700 dark:text-white">
              {loadingCompany ? 'Loading company...' : company?.name || 'Company not configured'}
            </span>
          </div>
        </div>

        {/* Feedback */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-400">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {/* Company warning */}
        {!loadingCompany && !company && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/30">
            <p className="font-semibold text-amber-800 dark:text-amber-300">
              Company profile required
            </p>
            <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
              Complete your company profile before creating job postings.
            </p>
            <button
              onClick={() => navigate('/recruiter/company')}
              className="mt-3 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Complete Company Profile
            </button>
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submitJob('published')
          }}
          className="space-y-6"
        >

          {/* Basic information */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/40">
                <BriefcaseBusiness size={21} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Basic Information
                </h2>
                <p className="text-xs text-slate-500">
                  Enter the position details.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Job Title *
                </label>
                <input
                  required
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Software Engineer"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Job Description *
                </label>
                <textarea
                  required
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={6}
                  placeholder="Describe the role, responsibilities, required skills and qualifications..."
                  className={inputClass}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Job Type *
                  </label>
                  <select
                    name="job_type"
                    value={form.job_type}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="full_time">Full Time</option>
                    <option value="internship">Internship</option>
                    <option value="contract">Contract</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    <MapPin size={15} className="mr-1 inline" />
                    Location *
                  </label>
                  <input
                    required
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="e.g. Chennai / Remote"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Compensation and eligibility */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-950/40">
                <GraduationCap size={21} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Compensation & Eligibility
                </h2>
                <p className="text-xs text-slate-500">
                  Define salary and academic requirements.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  <IndianRupee size={15} className="mr-1 inline" />
                  Annual Salary (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="salary"
                  value={form.salary}
                  onChange={handleChange}
                  placeholder="e.g. 600000"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-slate-400">
                  Enter annual salary in rupees.
                </p>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Minimum CGPA
                </label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.01"
                  name="min_cgpa"
                  value={form.min_cgpa}
                  onChange={handleChange}
                  placeholder="e.g. 7.00"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-6">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Eligible Departments *
              </label>
              <p className="mt-1 text-xs text-slate-500">
                Select all departments eligible to apply.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {departments.map((department) => {
                  const selected =
                    form.eligible_departments.includes(department)

                  return (
                    <button
                      type="button"
                      key={department}
                      onClick={() => toggleDepartment(department)}
                      className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                        selected
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {department}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          {/* Application deadline */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600 dark:bg-amber-950/40">
                <CalendarDays size={21} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Application Deadline
                </h2>
                <p className="text-xs text-slate-500">
                  Set the final date for applications.
                </p>
              </div>
            </div>

            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Last Date to Apply
            </label>
            <input
              type="date"
              name="deadline"
              min={new Date().toLocaleDateString('en-CA')}
              value={form.deadline}
              onChange={handleChange}
              className={inputClass}
            />
          </section>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={() => navigate('/recruiter/jobs')}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X size={17} />
              Cancel
            </button>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={saving || loadingCompany || !company}
                onClick={() => submitJob('draft')}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Save size={17} />
                Save Draft
              </button>

              <button
                type="submit"
                disabled={saving || loadingCompany || !company}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Send size={17} />
                )}
                {saving ? 'Saving...' : 'Publish Job'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </RecruiterLayout>
  )
}