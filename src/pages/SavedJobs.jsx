import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  Search,
  MapPin,
  CalendarDays,
  BriefcaseBusiness,
  Trash2,
  ArrowUpRight,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'

import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

function formatDate(date) {
  if (!date) return 'No deadline'

  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function SavedJobs() {
  const { user } = useAuth()

  const [savedJobs, setSavedJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [removing, setRemoving] = useState(null)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  const cardClass =
    'rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'

  useEffect(() => {
    if (user?.id) loadSavedJobs()
  }, [user?.id])

  async function loadSavedJobs(isRefresh = false) {
    if (!user?.id) return

    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    setError('')

    try {
      const { data: savedData, error: savedError } = await supabase
        .from('saved_jobs')
        .select('id, student_id, job_id, created_at')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })

      if (savedError) throw savedError

      if (!savedData?.length) {
        setSavedJobs([])
        return
      }

      const jobIds = [
        ...new Set(savedData.map((item) => item.job_id)),
      ]

      const { data: jobs, error: jobsError } = await supabase
        .from('jobs')
        .select('id, title, location, job_type, salary, deadline, status, company_id')
        .in('id', jobIds)

      if (jobsError) throw jobsError

      const companyIds = [
        ...new Set((jobs || []).map((job) => job.company_id).filter(Boolean)),
      ]

      let companies = []

      if (companyIds.length) {
        const { data, error: companyError } = await supabase
          .from('companies')
          .select('id, name')
          .in('id', companyIds)

        if (companyError) throw companyError

        companies = data || []
      }

      const combined = savedData
        .map((saved) => {
          const job = (jobs || []).find(
            (item) => item.id === saved.job_id
          )

          const company = companies.find(
            (item) => item.id === job?.company_id
          )

          return {
            ...saved,
            job: job || null,
            company: company || null,
          }
        })
        .filter((item) => item.job)

      setSavedJobs(combined)
    } catch (err) {
      console.error('Saved jobs error:', err)
      setError(err.message || 'Unable to load saved jobs.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  async function removeSavedJob(savedId) {
    const confirmed = window.confirm(
      'Remove this job from your saved list?'
    )

    if (!confirmed) return

    setRemoving(savedId)

    try {
      const { error: deleteError } = await supabase
        .from('saved_jobs')
        .delete()
        .eq('id', savedId)
        .eq('student_id', user.id)

      if (deleteError) throw deleteError

      setSavedJobs((previous) =>
        previous.filter((item) => item.id !== savedId)
      )
    } catch (err) {
      console.error('Remove saved job:', err)
      setError(err.message || 'Unable to remove saved job.')
    } finally {
      setRemoving(null)
    }
  }

  const filteredJobs = useMemo(() => {
    const query = search.toLowerCase()

    return savedJobs.filter((item) => {
      return (
        (item.job?.title || '').toLowerCase().includes(query) ||
        (item.company?.name || '').toLowerCase().includes(query) ||
        (item.job?.location || '').toLowerCase().includes(query)
      )
    })
  }, [savedJobs, search])

  const availableJobs = savedJobs.filter(
    (item) => item.job?.status === 'published'
  ).length

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Saved Jobs
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Keep track of opportunities you are interested in.
          </p>
        </div>

        <button
          onClick={() => loadSavedJobs(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <section className="grid grid-cols-2 gap-3">
        <div className={`${cardClass} p-4`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Saved
            </p>
            <Bookmark size={17} className="text-blue-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {loading ? '—' : savedJobs.length}
          </p>
        </div>

        <div className={`${cardClass} p-4`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Published Jobs
            </p>
            <BriefcaseBusiness size={17} className="text-emerald-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {loading ? '—' : availableJobs}
          </p>
        </div>
      </section>

      {/* Search */}
      <div className="relative w-full sm:max-w-sm">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search saved jobs..."
          className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      {/* Continue with Part 2 */}
      {/* Loading */}
      {loading && (
        <div className={`${cardClass} flex items-center justify-center gap-3 py-14`}>
          <LoaderCircle size={20} className="animate-spin text-blue-600" />
          <span className="text-sm text-slate-500">Loading saved jobs...</span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className={`${cardClass} p-4`}>
          <div className="flex items-start gap-3">
            <AlertCircle size={19} className="mt-0.5 text-red-500" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Something went wrong
              </p>
              <p className="mt-1 break-words text-sm text-slate-500 dark:text-slate-400">
                {error}
              </p>
              <button
                onClick={() => loadSavedJobs()}
                className="mt-2 text-sm font-semibold text-blue-600"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && savedJobs.length === 0 && (
        <div className={`${cardClass} px-5 py-14 text-center`}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <Bookmark size={22} />
          </div>

          <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            No saved jobs yet
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Save interesting job opportunities while browsing, and they will appear here.
          </p>

          <Link
            to="/jobs"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Browse Jobs
            <ArrowUpRight size={16} />
          </Link>
        </div>
      )}

      {/* Search empty state */}
      {!loading && !error && savedJobs.length > 0 && filteredJobs.length === 0 && (
        <div className={`${cardClass} py-12 text-center`}>
          <Search size={23} className="mx-auto text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            No matching jobs
          </p>
          <button
            onClick={() => setSearch('')}
            className="mt-2 text-sm font-medium text-blue-600"
          >
            Clear search
          </button>
        </div>
      )}

      {/* Saved job cards */}
      {!loading && !error && filteredJobs.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Your saved opportunities
            </h2>
            <span className="text-xs text-slate-400">
              {filteredJobs.length} jobs
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {filteredJobs.map((item) => {
              const job = item.job
              const isPublished = job?.status === 'published'

              return (
                <article
                  key={item.id}
                  className={`${cardClass} min-w-0 p-4 transition hover:border-blue-200 dark:hover:border-blue-900`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                        <BriefcaseBusiness size={19} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {job.title}
                        </h3>
                        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                          {item.company?.name || 'Company unavailable'}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => removeSavedJob(item.id)}
                      disabled={removing === item.id}
                      title="Remove saved job"
                      className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-500/10"
                    >
                      {removing === item.id ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={13} />
                      {job.location || 'Location not specified'}
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <BriefcaseBusiness size={13} />
                      {job.job_type || 'Not specified'}
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={13} />
                      Deadline: {formatDate(job.deadline)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <span className={`text-xs font-semibold ${
                      isPublished
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}>
                      {isPublished ? '● Active opportunity' : '● Not currently active'}
                    </span>

                    {isPublished && (
                      <Link
                        to={`/jobs/${job.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        View Job
                        <ArrowUpRight size={14} />
                      </Link>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

    </main>
  )
}