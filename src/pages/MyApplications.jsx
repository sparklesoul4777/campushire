import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BriefcaseBusiness,
  CalendarDays,
  Search,
  LoaderCircle,
  AlertCircle,
  ArrowUpRight,
  RefreshCw,
  FileText,
  SlidersHorizontal,
} from 'lucide-react'

import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const statusConfig = {
  applied: {
    label: 'Applied',
    style: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  },
  under_review: {
    label: 'Under Review',
    style: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  },
  shortlisted: {
    label: 'Shortlisted',
    style: 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400',
  },
  selected: {
    label: 'Selected',
    style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  },
  rejected: {
    label: 'Not Selected',
    style: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
  },
}

function formatDate(date) {
  if (!date) return 'Date unavailable'

  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig.applied

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${config.style}`}>
      {config.label}
    </span>
  )
}

export default function MyApplications() {
  const { user } = useAuth()

  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (user?.id) {
      loadApplications()
    }
  }, [user?.id])

  async function loadApplications(isRefresh = false) {
    if (!user?.id) return

    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    try {
      const { data: applicationData, error: applicationError } =
        await supabase
          .from('applications')
          .select('id, student_id, job_id, status, applied_at')
          .eq('student_id', user.id)
          .order('applied_at', { ascending: false })

      if (applicationError) throw applicationError

      if (!applicationData?.length) {
        setApplications([])
        return
      }

      const jobIds = [
        ...new Set(applicationData.map((item) => item.job_id)),
      ]

      const { data: jobs, error: jobsError } = await supabase
        .from('jobs')
        .select('id, title, location, job_type, salary, company_id')
        .in('id', jobIds)

      if (jobsError) throw jobsError

      const companyIds = [
        ...new Set((jobs || []).map((job) => job.company_id).filter(Boolean)),
      ]

      let companies = []

      if (companyIds.length > 0) {
        const { data, error: companyError } = await supabase
          .from('companies')
          .select('id, name')
          .in('id', companyIds)

        if (companyError) throw companyError

        companies = data || []
      }

      const combined = applicationData.map((application) => {
        const job = (jobs || []).find(
          (item) => item.id === application.job_id
        )

        const company = companies.find(
          (item) => item.id === job?.company_id
        )

        return {
          ...application,
          job: job || null,
          company: company || null,
        }
      })

      setApplications(combined)
    } catch (err) {
      console.error('My Applications:', err)
      setError(err.message || 'Unable to load your applications.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const stats = useMemo(() => ({
    total: applications.length,
    review: applications.filter(
      (item) => item.status === 'under_review'
    ).length,
    shortlisted: applications.filter(
      (item) => item.status === 'shortlisted'
    ).length,
    selected: applications.filter(
      (item) => item.status === 'selected'
    ).length,
  }), [applications])

  const filteredApplications = useMemo(() => {
    return applications.filter((item) => {
      const query = search.toLowerCase()

      const matchesSearch =
        (item.job?.title || '').toLowerCase().includes(query) ||
        (item.company?.name || '').toLowerCase().includes(query)

      const matchesFilter =
        filter === 'all' || item.status === filter

      return matchesSearch && matchesFilter
    })
  }, [applications, search, filter])

  const cardClass =
    'rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track your job applications and recruitment progress.
          </p>
        </div>

        <button
          onClick={() => loadApplications(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw
            size={15}
            className={refreshing ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: 'Total Applied',
            value: stats.total,
            icon: BriefcaseBusiness,
            color: 'text-blue-600 bg-blue-50 dark:bg-blue-500/10',
          },
          {
            label: 'Under Review',
            value: stats.review,
            icon: FileText,
            color: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10',
          },
          {
            label: 'Shortlisted',
            value: stats.shortlisted,
            icon: SlidersHorizontal,
            color: 'text-purple-600 bg-purple-50 dark:bg-purple-500/10',
          },
          {
            label: 'Selected',
            value: stats.selected,
            icon: BriefcaseBusiness,
            color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10',
          },
        ].map((stat) => {
          const Icon = stat.icon

          return (
            <div key={stat.label} className={`${cardClass} p-4`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {stat.label}
                </span>
                <span className={`rounded-lg p-2 ${stat.color}`}>
                  <Icon size={16} />
                </span>
              </div>

              <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {loading ? '—' : stat.value}
              </p>
            </div>
          )
        })}
      </section>

      {/* Recruitment progress */}
      <section className={`${cardClass} p-4 sm:p-5`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Application Overview
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Your current recruitment progress
            </p>
          </div>

          <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
            {stats.total} Applications
          </span>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-1.5">
          {[
            { label: 'Applied', value: applications.filter(a => a.status === 'applied').length, color: 'bg-blue-500' },
            { label: 'Review', value: stats.review, color: 'bg-amber-500' },
            { label: 'Shortlisted', value: stats.shortlisted, color: 'bg-purple-500' },
            { label: 'Selected', value: stats.selected, color: 'bg-emerald-500' },
          ].map((item) => (
            <div key={item.label} className="min-w-0">
              <div className={`h-1.5 rounded-full ${item.color}`} />
              <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                {item.value}
              </p>
              <p className="truncate text-[10px] text-slate-400">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Part 2 continues below */}
      {/* Search and filters */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Your Applications
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {filteredApplications.length} applications found
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search job or company..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Status filters */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { label: 'All', value: 'all' },
            { label: 'Applied', value: 'applied' },
            { label: 'Under Review', value: 'under_review' },
            { label: 'Shortlisted', value: 'shortlisted' },
            { label: 'Selected', value: 'selected' },
            { label: 'Not Selected', value: 'rejected' },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${
                filter === item.value
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Loading */}
      {loading && (
        <div className={`${cardClass} flex items-center justify-center gap-3 py-16`}>
          <LoaderCircle className="animate-spin text-blue-600" size={20} />
          <span className="text-sm text-slate-500">
            Loading your applications...
          </span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className={`${cardClass} p-5`}>
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 text-red-500" size={20} />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Unable to load applications
              </h3>
              <p className="mt-1 break-words text-sm text-slate-500 dark:text-slate-400">
                {error}
              </p>
              <button
                onClick={() => loadApplications()}
                className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && applications.length === 0 && (
        <div className={`${cardClass} px-5 py-14 text-center`}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <BriefcaseBusiness size={22} />
          </div>

          <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            No applications yet
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            You haven't applied for any jobs yet. Explore available opportunities and submit your first application.
          </p>

          <Link
            to="/jobs"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Explore Jobs
            <ArrowUpRight size={16} />
          </Link>
        </div>
      )}

      {/* No filter results */}
      {!loading && !error && applications.length > 0 && filteredApplications.length === 0 && (
        <div className={`${cardClass} py-12 text-center`}>
          <Search size={24} className="mx-auto text-slate-400" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            No matching applications
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try changing your search or status filter.
          </p>
          <button
            onClick={() => {
              setSearch('')
              setFilter('all')
            }}
            className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Application list */}
      {!loading && !error && filteredApplications.length > 0 && (
        <div className={`${cardClass} overflow-hidden`}>
          {/* Desktop table */}
          <div className="hidden md:block">
            <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_120px_110px_75px] items-center gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
              <span>Position</span>
              <span>Location</span>
              <span>Applied On</span>
              <span>Status</span>
              <span className="text-right">Action</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredApplications.map((application) => (
                <div
                  key={application.id}
                  className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_120px_110px_75px] items-center gap-3 px-5 py-4 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {application.job?.title || 'Job details unavailable'}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                      {application.company?.name || 'Company unavailable'}
                    </p>
                  </div>

                  <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {application.job?.location || 'Not specified'}
                  </span>

                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDate(application.applied_at)}
                  </span>

                  <div>
                    <StatusBadge status={application.status} />
                  </div>

                  <div className="text-right">
                    {application.job?.id ? (
                      <Link
                        to={`/jobs/${application.job.id}`}
                        title="View job"
                        className="inline-flex rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-500/10"
                      >
                        <ArrowUpRight size={17} />
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
            {filteredApplications.map((application) => (
              <div key={application.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {application.job?.title || 'Job details unavailable'}
                    </h3>
                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                      {application.company?.name || 'Company unavailable'}
                    </p>
                  </div>

                  <StatusBadge status={application.status} />
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <BriefcaseBusiness size={13} />
                    {application.job?.location || 'Location unavailable'}
                  </span>

                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={13} />
                    {formatDate(application.applied_at)}
                  </span>
                </div>

                {application.job?.id && (
                  <Link
                    to={`/jobs/${application.job.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    View job details
                    <ArrowUpRight size={14} />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="pb-2 text-center text-xs text-slate-400">
        Application information is synced with CampusHire.
      </p>
    </main>
  )
}