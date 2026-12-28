import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  MapPin,
  BriefcaseBusiness,
  Clock3,
  IndianRupee,
  GraduationCap,
  LoaderCircle,
  AlertCircle,
  ArrowUpRight,
  SlidersHorizontal,
  Building2,
  RefreshCw,
  CalendarX,
} from 'lucide-react'

import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function Jobs() {
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [jobType, setJobType] = useState('all')
  const [location, setLocation] = useState('all')
  const [refreshKey, setRefreshKey] = useState(0)

  // Fetch published jobs
  useEffect(() => {
    let active = true

    async function fetchJobs() {
      setLoading(true)
      setError('')

      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('status', 'published')
        .order('created_at', { ascending: false })

      if (!active) return

      if (error) {
        setError(error.message)
        setJobs([])
      } else {
        setJobs(data || [])
      }

      setLoading(false)
    }

    fetchJobs()

    return () => {
      active = false
    }
  }, [refreshKey])

  // Normalize job type
  const normalizeType = value =>
    (value || '')
      .toLowerCase()
      .replace(/[\s-]+/g, '_')

  // Check deadline
  const isExpired = deadline => {
    if (!deadline) return false

    const today = new Date()
    const todayString = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-')

    return deadline < todayString
  }

  // Format deadline
  const formatDate = date => {
    if (!date) return 'No deadline specified'

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }
    )
  }

  // Available locations
  const locations = useMemo(() => {
    return [
      ...new Set(
        jobs
          .map(job => job.location?.trim())
          .filter(Boolean)
      ),
    ].sort()
  }, [jobs])

  // Search and filter jobs
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const searchText = search.trim().toLowerCase()

      const searchableContent = [
        job.title,
        job.description,
        job.location,
        job.job_type,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      const matchesSearch =
        !searchText || searchableContent.includes(searchText)

      const matchesType =
        jobType === 'all' ||
        normalizeType(job.job_type) === jobType

      const matchesLocation =
        location === 'all' ||
        job.location?.trim() === location

      return matchesSearch && matchesType && matchesLocation
    })
  }, [jobs, search, jobType, location])

  // CGPA-only eligibility check
  const checkEligibility = job => {
    const minimumCgpa = job.min_cgpa

    // No minimum CGPA: everyone can apply
    if (minimumCgpa == null || minimumCgpa === '') {
      return 'eligible'
    }

    const studentCgpa = profile?.cgpa

    // Missing CGPA
    if (
      studentCgpa == null ||
      studentCgpa === '' ||
      !Number.isFinite(Number(studentCgpa))
    ) {
      return 'unknown'
    }

    // Compare CGPA only; department does not matter
    return Number(studentCgpa) >= Number(minimumCgpa)
      ? 'eligible'
      : 'ineligible'
  }

  // Clear filters
  const clearFilters = () => {
    setSearch('')
    setJobType('all')
    setLocation('all')
  }

  // View job details
  const viewJob = jobId => {
    navigate(`/jobs/${jobId}`)
  }

  // Apply for job
  const applyForJob = jobId => {
    navigate(`/jobs/${jobId}/apply`)
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold tracking-wide text-blue-600 dark:text-blue-400">
            STUDENT WORKSPACE / OPPORTUNITIES
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Explore Jobs
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Discover opportunities that match your career goals.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-5 py-3 dark:border-slate-700 dark:bg-[#172235]">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Available opportunities
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {loading ? '—' : filteredJobs.length}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#172235]">
        <div className="flex flex-col gap-4 lg:flex-row">

          {/* Search */}
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search job title, skills or keywords..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-12 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101828] dark:text-white"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-col gap-3 sm:flex-row">

            <div className="relative">
              <SlidersHorizontal
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                value={jobType}
                onChange={e => setJobType(e.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101828] dark:text-white"
              >
                <option value="all">All job types</option>
                <option value="full_time">Full Time</option>
                <option value="internship">Internship</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
              </select>
            </div>

            <select
              value={location}
              onChange={e => setLocation(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101828] dark:text-white sm:w-48"
            >
              <option value="all">All locations</option>

              {locations.map(place => (
                <option key={place} value={place}>
                  {place}
                </option>
              ))}
            </select>

          </div>
        </div>

        {/* Active filters */}
        {(search || jobType !== 'all' || location !== 'all') && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-700">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredJobs.length} matching opportunities
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/10 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            />

            <div>
              <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                Unable to load jobs
              </p>

              <p className="mt-1 text-xs text-red-600 dark:text-red-300">
                {error}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRefreshKey(value => value + 1)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
          >
            <RefreshCw size={14} />
            Try again
          </button>
        </div>
      )}

      {/* Job listings */}
      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <div className="text-center">
            <LoaderCircle
              size={34}
              className="mx-auto animate-spin text-blue-600"
            />

            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Loading opportunities...
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center dark:border-slate-700 dark:bg-[#172235]">
          <BriefcaseBusiness
            size={36}
            className="mx-auto text-slate-400"
          />

          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Jobs are temporarily unavailable.
          </p>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center dark:border-slate-700 dark:bg-[#172235]">
          <BriefcaseBusiness
            size={40}
            className="mx-auto text-slate-400"
          />

          <h3 className="mt-4 font-bold text-slate-800 dark:text-white">
            No opportunities found
          </h3>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Try changing your search or filters.
          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredJobs.map(job => {
            const eligibility = checkEligibility(job)
            const expired = isExpired(job.deadline)

            const canApply =
              eligibility !== 'ineligible' && !expired

            return (
              <article
                key={job.id}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg dark:border-slate-800 dark:bg-[#172235] dark:hover:border-blue-500/40"
              >

                {/* Card header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    <Building2 size={23} />
                  </div>

                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold capitalize text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                    {job.job_type?.replace(/[_-]/g, ' ') || 'Opportunity'}
                  </span>
                </div>

                {/* Job title */}
                <h2 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
                  {job.title || 'Untitled opportunity'}
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Company opportunity
                </p>

                {/* Description */}
                <p className="mt-4 line-clamp-3 min-h-[60px] text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {job.description || 'No job description provided.'}
                </p>

                {/* Job information */}
                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-700">

                  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <MapPin size={16} className="shrink-0" />
                    <span>
                      {job.location || 'Location not specified'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <IndianRupee size={16} className="shrink-0" />
                    <span>
                      {job.salary != null
                        ? Number(job.salary).toLocaleString('en-IN')
                        : 'Salary not specified'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <GraduationCap size={16} className="shrink-0" />
                    <span>
                      Minimum CGPA: {job.min_cgpa ?? 'Not specified'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    {expired ? (
                      <CalendarX size={16} className="shrink-0 text-red-500" />
                    ) : (
                      <Clock3 size={16} className="shrink-0" />
                    )}

                    <span className={expired ? 'text-red-500' : ''}>
                      Deadline: {formatDate(job.deadline)}
                    </span>
                  </div>
                </div>

                {/* Eligibility */}
                <div className="mt-4">
                  {eligibility === 'eligible' ? (
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      ✓ Eligible to apply
                    </span>
                  ) : eligibility === 'ineligible' ? (
                    <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                      ✕ CGPA requirement not met
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                      ! Add your CGPA to verify eligibility
                    </span>
                  )}
                </div>

                {/* Action buttons */}
                <div className="mt-auto mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-slate-700">

                  <button
                    type="button"
                    onClick={() => viewJob(job.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    View Details
                  </button>

                  <button
                    type="button"
                    disabled={!canApply}
                    onClick={() => applyForJob(job.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
                  >
                    {expired
                      ? 'Closed'
                      : eligibility === 'ineligible'
                        ? 'Not Eligible'
                        : 'Apply Now'}

                    {!expired && eligibility !== 'ineligible' && (
                      <ArrowUpRight size={15} />
                    )}
                  </button>

                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}