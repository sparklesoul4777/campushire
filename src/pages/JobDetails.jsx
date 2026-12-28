import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  MapPin,
  BriefcaseBusiness,
  IndianRupee,
  GraduationCap,
  CalendarDays,
  Building2,
  Clock3,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  FileText,
  ArrowUpRight,
} from 'lucide-react'

import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function JobDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()

  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchJob = async () => {
      setLoading(true)
      setError('')
      setJob(null)

      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', id)
        .eq('status', 'published')
        .maybeSingle()

      if (error) {
        setError(error.message)
      } else if (!data) {
        setError('This job is unavailable or has been closed.')
      } else {
        setJob(data)
      }

      setLoading(false)
    }

    fetchJob()
  }, [id])

  const isEligible = () => {
    if (!job) return false

    const department = profile?.department
    const cgpa = Number(profile?.cgpa)

    const departmentEligible =
      !job.eligible_departments?.length ||
      (
        department &&
        job.eligible_departments.some(
          item => item.toLowerCase() === department.toLowerCase()
        )
      )

    const cgpaEligible =
      job.min_cgpa == null ||
      (
        profile?.cgpa != null &&
        Number.isFinite(cgpa) &&
        cgpa >= Number(job.min_cgpa)
      )

    return departmentEligible && cgpaEligible
  }

  const formatDate = date => {
    if (!date) return 'Not specified'

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }
    )
  }

  // Loading State
  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <LoaderCircle
          size={35}
          className="animate-spin text-blue-600"
        />
      </div>
    )
  }

  // Error State
  if (error || !job) {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center">
        <AlertCircle
          size={42}
          className="mx-auto text-red-500"
        />

        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          Job not available
        </h2>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {error || 'Unable to load job details.'}
        </p>

        <button
          onClick={() => navigate('/jobs')}
          className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Back to Jobs
        </button>
      </div>
    )
  }

  const eligible = isEligible()

  return (
    <div className="mx-auto max-w-6xl space-y-7">

      {/* Back Navigation */}
      <button
        onClick={() => navigate('/jobs')}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-600 dark:text-slate-400"
      >
        <ArrowLeft size={18} />
        Back to Opportunities
      </button>

      {/* Job Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#172235]">

        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">

          <div className="flex gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Building2 size={30} />
            </div>

            <div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                {job.job_type || 'Opportunity'}
              </span>

              <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                {job.title}
              </h1>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Job opportunity posted by a recruiter
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/jobs')}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
          >
            Explore More Jobs
          </button>

        </div>

        {/* Job Highlights */}
        <div className="mt-8 grid gap-5 border-t border-slate-100 pt-7 dark:border-slate-700 sm:grid-cols-2 lg:grid-cols-4">

          <Highlight
            icon={<MapPin size={19} />}
            label="Location"
            value={job.location || 'Not specified'}
          />

          <Highlight
            icon={<BriefcaseBusiness size={19} />}
            label="Employment Type"
            value={job.job_type || 'Not specified'}
          />

          <Highlight
            icon={<IndianRupee size={19} />}
            label="Salary / Package"
            value={
              job.salary != null
                ? `₹${Number(job.salary).toLocaleString('en-IN')}`
                : 'Not specified'
            }
          />

          <Highlight
            icon={<CalendarDays size={19} />}
            label="Application Deadline"
            value={formatDate(job.deadline)}
          />

        </div>
      </section>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">

        {/* Description */}
        <div className="space-y-6">

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#172235]">

            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              About This Opportunity
            </h2>

            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">
              {job.description || 'No description provided.'}
            </p>

          </section>

          {/* Eligibility */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#172235]">

            <div className="flex items-center gap-2">
              <GraduationCap
                size={22}
                className="text-blue-600"
              />

              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Eligibility Criteria
              </h2>
            </div>

            <div className="mt-5 space-y-4">

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Minimum CGPA
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-white">
                  {job.min_cgpa ?? 'No minimum CGPA specified'}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Eligible Departments
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-white">
                  {job.eligible_departments?.length
                    ? job.eligible_departments.join(', ')
                    : 'All Departments'}
                </p>
              </div>

            </div>

          </section>

        </div>

        {/* Application Sidebar */}
        <aside className="space-y-5">

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#172235]">

            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Application Overview
            </h2>

            <div className="mt-5 space-y-5">

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-500/10">
                  <GraduationCap size={19} />
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Your CGPA
                  </p>

                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {profile?.cgpa ?? 'Not updated'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-500/10">
                  <Building2 size={19} />
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Your Department
                  </p>

                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {profile?.department || 'Not updated'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-500/10">
                  <Clock3 size={19} />
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Deadline
                  </p>

                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {formatDate(job.deadline)}
                  </p>
                </div>
              </div>

            </div>

            {/* Eligibility Status */}
            <div
              className={`mt-6 rounded-xl p-4 ${
                eligible
                  ? 'bg-emerald-50 dark:bg-emerald-500/10'
                  : 'bg-amber-50 dark:bg-amber-500/10'
              }`}
            >

              <div className="flex items-center gap-2">
                {eligible ? (
                  <CheckCircle2
                    size={19}
                    className="text-emerald-600"
                  />
                ) : (
                  <AlertCircle
                    size={19}
                    className="text-amber-600"
                  />
                )}

                <p
                  className={`text-sm font-bold ${
                    eligible
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {eligible
                    ? 'Meets listed eligibility'
                    : 'Eligibility needs attention'}
                </p>
              </div>

              <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                {eligible
                  ? 'Your available profile information meets the listed CGPA and department criteria.'
                  : 'Check your profile details and the job requirements before applying.'}
              </p>

            </div>

            <button
              onClick={() => {
                if (eligible) {
                  navigate(`/jobs/${job.id}/apply`)
                } else {
                  navigate('/profile')
                }
              }}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              {eligible ? 'Apply Now' : 'Update My Profile'}
              <ArrowUpRight size={17} />
            </button>

            <p className="mt-3 text-center text-xs text-slate-400">
              Review all requirements before applying.
            </p>

          </section>

          {/* Application Tip */}
          <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 dark:border-blue-900 dark:bg-blue-500/5">

            <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
              <FileText size={19} />

              <h3 className="text-sm font-bold">
                Application Tip
              </h3>
            </div>

            <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-400">
              Keep your resume updated and select the version that best matches this job role.
            </p>

          </section>

        </aside>
      </div>
    </div>
  )
}

function Highlight({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>

        <p className="mt-1 break-words text-sm font-semibold capitalize text-slate-800 dark:text-white">
          {value}
        </p>
      </div>
    </div>
  )
}