import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  BriefcaseBusiness,
  MapPin,
  CalendarDays,
  Users,
  Pencil,
  Trash2,
  Eye,
  RefreshCw,
  Filter,
} from 'lucide-react'

import RecruiterLayout from '../components/RecruiterLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

export default function RecruiterJobs() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [jobs, setJobs] = useState([])
  const [applicationCounts, setApplicationCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [actionLoading, setActionLoading] = useState(null)

  const loadJobs = async () => {
    if (!user) return

    setLoading(true)
    setError('')

    const { data, error: jobsError } = await supabase
      .from('jobs')
      .select('*')
      .eq('recruiter_id', user.id)
      .order('created_at', { ascending: false })

    if (jobsError) {
      setError(jobsError.message)
      setJobs([])
      setLoading(false)
      return
    }

    const jobList = data || []
    setJobs(jobList)

    if (jobList.length > 0) {
      const jobIds = jobList.map((job) => job.id)

      const { data: applications, error: applicationError } =
        await supabase
          .from('applications')
          .select('job_id')
          .in('job_id', jobIds)

      if (applicationError) {
        console.error('Application count error:', applicationError.message)
      } else {
        const counts = {}

        applications?.forEach((application) => {
          counts[application.job_id] =
            (counts[application.job_id] || 0) + 1
        })

        setApplicationCounts(counts)
      }
    } else {
      setApplicationCounts({})
    }

    setLoading(false)
  }

  useEffect(() => {
    loadJobs()
  }, [user])

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const matchesSearch =
        job.title?.toLowerCase().includes(search.toLowerCase()) ||
        job.location?.toLowerCase().includes(search.toLowerCase())

      const matchesFilter =
        filter === 'all' || job.status === filter

      return matchesSearch && matchesFilter
    })
  }, [jobs, search, filter])

  const updateStatus = async (job) => {
    const nextStatus =
      job.status === 'published' ? 'closed' : 'published'

    setActionLoading(job.id)

    const { error } = await supabase
      .from('jobs')
      .update({ status: nextStatus })
      .eq('id', job.id)
      .eq('recruiter_id', user.id)

    if (error) {
      alert(error.message)
    } else {
      await loadJobs()
    }

    setActionLoading(null)
  }

  const deleteJob = async (job) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${job.title}"?`
    )

    if (!confirmed) return

    setActionLoading(job.id)

    const { error } = await supabase
      .from('jobs')
      .delete()
      .eq('id', job.id)
      .eq('recruiter_id', user.id)

    if (error) {
      alert(error.message)
    } else {
      await loadJobs()
    }

    setActionLoading(null)
  }

  const stats = {
    total: jobs.length,
    published: jobs.filter((job) => job.status === 'published').length,
    drafts: jobs.filter((job) => job.status === 'draft').length,
    closed: jobs.filter((job) => job.status === 'closed').length,
  }
  return (
    <RecruiterLayout>
      <div className="space-y-6">

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              My Jobs
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage your job postings and track applications.
            </p>
          </div>

          <button
            onClick={() => navigate('/recruiter/jobs/new')}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
          >
            <Plus size={18} />
            Create New Job
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Jobs', value: stats.total, icon: BriefcaseBusiness, color: 'blue' },
            { label: 'Published', value: stats.published, icon: Eye, color: 'emerald' },
            { label: 'Drafts', value: stats.drafts, icon: Pencil, color: 'amber' },
            { label: 'Closed', value: stats.closed, icon: Filter, color: 'rose' },
          ].map((item) => {
            const Icon = item.icon

            return (
              <div
                key={item.label}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{item.label}</p>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
                      {item.value}
                    </h2>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-slate-800 text-blue-600">
                    <Icon size={22} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={19}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search job title or location..."
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          >
            <option value="all">All Jobs</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
            <option value="closed">Closed</option>
          </select>

          <button
            onClick={loadJobs}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 text-red-700 border border-red-200">
            {error}
          </div>
        )}

        {/* Job List */}
        {loading ? (
          <div className="text-center py-16 text-slate-500">
            Loading your jobs...
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center py-16 px-6">
            <BriefcaseBusiness size={42} className="mx-auto text-slate-400" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-4">
              No jobs found
            </h3>
            <p className="text-sm text-slate-500 mt-2">
              {search || filter !== 'all'
                ? 'Try changing your search or filter.'
                : 'You have not posted any jobs yet. Create your first opening!'}
            </p>
            {!search && filter === 'all' && (
              <button
                onClick={() => navigate('/recruiter/jobs/new')}
                className="mt-5 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold"
              >
                Post Your First Job
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-blue-300 dark:hover:border-blue-700 transition"
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">

                  {/* Job Details */}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {job.title}
                      </h3>

                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${
                          job.status === 'published'
                            ? 'bg-emerald-100 text-emerald-700'
                            : job.status === 'closed'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {job.status || 'draft'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3 text-sm text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <MapPin size={15} />
                        {job.location || 'Location not specified'}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <BriefcaseBusiness size={15} />
                        {job.job_type || 'Not specified'}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={15} />
                        Deadline: {job.deadline || 'Not specified'}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Users size={15} />
                        {applicationCounts[job.id] || 0} Applicants
                      </span>
                    </div>

                    <p className="text-sm text-slate-500 mt-3">
                      {job.salary != null
                        ? `Salary: ₹${Number(job.salary).toLocaleString('en-IN')}`
                        : 'Salary not specified'}
                      {job.min_cgpa != null
                        ? ` · Minimum CGPA: ${job.min_cgpa}`
                        : ''}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => navigate(`/jobs/${job.id}`)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm"
                    >
                      <Eye size={16} />
                      View
                    </button>

                    <button
                      onClick={() => navigate(`/recruiter/jobs/${job.id}/edit`)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-sm"
                    >
                      <Pencil size={16} />
                      Edit
                    </button>

                    <button
                      onClick={() => updateStatus(job)}
                      disabled={actionLoading === job.id}
                      className="px-3 py-2 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 text-sm disabled:opacity-50"
                    >
                      {actionLoading === job.id
                        ? 'Please wait...'
                        : job.status === 'published'
                        ? 'Close Job'
                        : 'Publish Job'}
                    </button>

                    <button
                      onClick={() => deleteJob(job)}
                      disabled={actionLoading === job.id}
                      className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                      title="Delete job"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </RecruiterLayout>
  )
}