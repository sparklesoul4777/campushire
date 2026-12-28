import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  BriefcaseBusiness,
  Building2,
  Users,
  Eye,
  X,
  MapPin,
  CalendarDays,
  GraduationCap,
  IndianRupee,
  AlertCircle,
  Power,
  Trash2,
} from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import { supabase } from '../lib/supabaseClient'

const STATUS_OPTIONS = ['all', 'published', 'draft', 'closed']

function formatStatus(status) {
  return (status || 'unknown')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, letter => letter.toUpperCase())
}

function formatDate(date) {
  if (!date) return 'Not specified'

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatSalary(salary) {
  if (salary === null || salary === undefined || salary === '') {
    return 'Not disclosed'
  }

  return `₹${Number(salary).toLocaleString('en-IN')}`
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#172235]">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {title}
        </p>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">
        {value}
      </p>
    </div>
  )
}

export default function AdminJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedJob, setSelectedJob] = useState(null)
  const [processingId, setProcessingId] = useState(null)

  const loadJobs = useCallback(async () => {
    setLoading(true)
    setError('')
    setMessage('')

    try {
      // Fetch all job postings
      const { data: jobRows, error: jobError } = await supabase
        .from('jobs')
        .select('*')
        .order('created_at', { ascending: false })

      if (jobError) throw jobError

      const rows = jobRows || []

      if (rows.length === 0) {
        setJobs([])
        return
      }

      // Collect recruiter and company IDs
      const recruiterIds = [
        ...new Set(rows.map(job => job.recruiter_id).filter(Boolean)),
      ]

      const companyIds = [
        ...new Set(rows.map(job => job.company_id).filter(Boolean)),
      ]

      // Fetch related records separately
      const queries = await Promise.all([
        recruiterIds.length
          ? supabase
              .from('profiles')
              .select('id, full_name, email')
              .in('id', recruiterIds)
          : Promise.resolve({ data: [], error: null }),

        companyIds.length
          ? supabase
              .from('companies')
              .select('*')
              .in('id', companyIds)
          : Promise.resolve({ data: [], error: null }),
      ])

      const [recruiterResult, companyResult] = queries

      if (recruiterResult.error) throw recruiterResult.error
      if (companyResult.error) throw companyResult.error

      const recruiterMap = new Map(
        (recruiterResult.data || []).map(person => [person.id, person])
      )

      const companyMap = new Map(
        (companyResult.data || []).map(company => [company.id, company])
      )

      const combined = rows.map(job => ({
        ...job,
        recruiter: recruiterMap.get(job.recruiter_id) || null,
        company: companyMap.get(job.company_id) || null,
      }))

      setJobs(combined)
    } catch (err) {
      console.error('Jobs loading error:', err)
      setError(err.message || 'Unable to load job postings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadJobs()
  }, [loadJobs])

  // Search and status filters
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const searchText = search.toLowerCase()

      const matchesSearch = [
        job.title,
        job.description,
        job.location,
        job.company?.name,
        job.recruiter?.full_name,
        job.recruiter?.email,
      ].some(value =>
        String(value || '').toLowerCase().includes(searchText)
      )

      const matchesStatus =
        statusFilter === 'all' || job.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [jobs, search, statusFilter])

  // Dashboard statistics
  const stats = useMemo(() => ({
    total: jobs.length,
    published: jobs.filter(job => job.status === 'published').length,
    draft: jobs.filter(job => job.status === 'draft').length,
    closed: jobs.filter(job => job.status === 'closed').length,
  }), [jobs])

  // Close or reopen a job posting
  async function updateJobStatus(job) {
    const nextStatus =
      job.status === 'published' ? 'closed' : 'published'

    const confirmed = window.confirm(
      `Are you sure you want to ${nextStatus === 'closed' ? 'close' : 'publish'} "${job.title}"?`
    )

    if (!confirmed) return

    setProcessingId(job.id)
    setError('')
    setMessage('')

    try {
      const { error: updateError } = await supabase
        .from('jobs')
        .update({ status: nextStatus })
        .eq('id', job.id)

      if (updateError) throw updateError

      setMessage(`Job "${job.title}" is now ${nextStatus}.`)
      await loadJobs()
    } catch (err) {
      console.error('Job status update error:', err)
      setError(err.message || 'Unable to update job status.')
    } finally {
      setProcessingId(null)
    }
  }

  // Delete a job posting
  async function deleteJob(job) {
    const confirmed = window.confirm(
      `Permanently delete "${job.title}"? This action cannot be undone.`
    )

    if (!confirmed) return

    setProcessingId(job.id)
    setError('')
    setMessage('')

    try {
      const { error: deleteError } = await supabase
        .from('jobs')
        .delete()
        .eq('id', job.id)

      if (deleteError) throw deleteError

      setSelectedJob(null)
      setMessage('Job posting deleted successfully.')
      await loadJobs()
    } catch (err) {
      console.error('Job deletion error:', err)
      setError(err.message || 'Unable to delete this job.')
    } finally {
      setProcessingId(null)
    }
  }
  return (
    <AdminLayout>
      <div className="space-y-7">

        {/* Page heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Administration / Jobs
            </p>

            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Jobs Management
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Monitor and manage all recruiter job postings.
            </p>
          </div>

          <button
            onClick={loadJobs}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={19} className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {message && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
            {message}
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Jobs"
            value={stats.total}
            icon={BriefcaseBusiness}
            color="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
          />

          <StatCard
            title="Published"
            value={stats.published}
            icon={Building2}
            color="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
          />

          <StatCard
            title="Draft Jobs"
            value={stats.draft}
            icon={Users}
            color="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
          />

          <StatCard
            title="Closed Jobs"
            value={stats.closed}
            icon={BriefcaseBusiness}
            color="bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
          />
        </div>

        {/* Search and filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#172235]">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search job, company, recruiter or location..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-[#101828] dark:text-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-[#101828] dark:text-white"
            >
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status === 'all' ? 'All Job Statuses' : formatStatus(status)}
                </option>
              ))}
            </select>
          </div>

          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Showing {filteredJobs.length} of {jobs.length} jobs
          </p>
        </div>

        {/* Jobs table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#172235]">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-700">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              All Job Postings
            </h2>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <div className="text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                <p className="mt-3 text-sm text-slate-500">
                  Loading job postings...
                </p>
              </div>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <BriefcaseBusiness
                size={38}
                className="mx-auto text-slate-300"
              />

              <h3 className="mt-4 font-semibold text-slate-800 dark:text-white">
                No jobs found
              </h3>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Job postings will appear here when recruiters create them.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-[#101828] dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Job Details</th>
                    <th className="px-5 py-4">Company</th>
                    <th className="px-5 py-4">Recruiter</th>
                    <th className="px-5 py-4">Deadline</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {filteredJobs.map(job => (
                    <tr
                      key={job.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {job.title}
                        </p>

                        <p className="mt-1 text-xs capitalize text-slate-500">
                          {job.job_type || 'Job'} • {job.location || 'Location not specified'}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-700 dark:text-slate-300">
                        {job.company?.name || 'Not available'}
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {job.recruiter?.full_name || 'Unknown recruiter'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {job.recruiter?.email || ''}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {formatDate(job.deadline)}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          job.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                            : job.status === 'closed'
                              ? 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'
                        }`}>
                          {formatStatus(job.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setSelectedJob(job)}
                            title="View job"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-blue-300 hover:text-blue-600 dark:border-slate-600 dark:text-slate-300"
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            onClick={() => updateJobStatus(job)}
                            disabled={processingId === job.id}
                            title={job.status === 'published' ? 'Close job' : 'Publish job'}
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-amber-300 hover:text-amber-600 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300"
                          >
                            <Power size={16} />
                          </button>

                          <button
                            onClick={() => deleteJob(job)}
                            disabled={processingId === job.id}
                            title="Delete job"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-red-300 hover:text-red-600 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Job details modal */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#172235]"
            onClick={event => event.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">
                  Job Posting Details
                </p>

                <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  {selectedJob.title}
                </h2>
              </div>

              <button
                onClick={() => setSelectedJob(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Company</p>
                <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                  {selectedJob.company?.name || 'Not available'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Recruiter</p>
                <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                  {selectedJob.recruiter?.full_name || 'Not available'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Job Type</p>
                <p className="mt-1 text-sm font-medium capitalize text-slate-900 dark:text-white">
                  {selectedJob.job_type || 'Not specified'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Location</p>
                <p className="mt-1 flex items-center gap-1 text-sm font-medium text-slate-900 dark:text-white">
                  <MapPin size={15} />
                  {selectedJob.location || 'Not specified'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Salary</p>
                <p className="mt-1 flex items-center gap-1 text-sm font-medium text-slate-900 dark:text-white">
                  <IndianRupee size={15} />
                  {formatSalary(selectedJob.salary)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Minimum CGPA</p>
                <p className="mt-1 flex items-center gap-1 text-sm font-medium text-slate-900 dark:text-white">
                  <GraduationCap size={16} />
                  {selectedJob.min_cgpa ?? 'No minimum'}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Application Deadline</p>
                <p className="mt-1 flex items-center gap-1 text-sm font-medium text-slate-900 dark:text-white">
                  <CalendarDays size={15} />
                  {formatDate(selectedJob.deadline)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Status</p>
                <p className="mt-1 text-sm font-semibold text-blue-600">
                  {formatStatus(selectedJob.status)}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Eligible Departments
              </h3>

              <div className="mt-2 flex flex-wrap gap-2">
                {(selectedJob.eligible_departments || []).length > 0
                  ? selectedJob.eligible_departments.map(department => (
                      <span
                        key={department}
                        className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                      >
                        {department}
                      </span>
                    ))
                  : <span className="text-sm text-slate-500">All departments / Not specified</span>
                }
              </div>
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Job Description
              </h3>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
                {selectedJob.description || 'No description provided.'}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => updateJobStatus(selectedJob)}
                disabled={processingId === selectedJob.id}
                className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {selectedJob.status === 'published'
                  ? 'Close Job'
                  : 'Publish Job'}
              </button>

              <button
                onClick={() => setSelectedJob(null)}
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-200"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}