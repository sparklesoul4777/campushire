import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  FileText,
  Eye,
  X,
  GraduationCap,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import { supabase } from '../lib/supabaseClient'

const STATUS_OPTIONS = [
  'all',
  'applied',
  'under_review',
  'shortlisted',
  'selected',
  'rejected',
]

const STATUS_STYLES = {
  applied: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
  under_review: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  shortlisted: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300',
  selected: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  rejected: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300',
}

function formatStatus(status) {
  return (status || 'applied')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, letter => letter.toUpperCase())
}

function formatDate(date) {
  if (!date) return 'Not available'

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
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

export default function AdminApplications() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedApplication, setSelectedApplication] = useState(null)
  const [resumeLoading, setResumeLoading] = useState(false)

  const loadApplications = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const { data: applicationRows, error: applicationError } =
        await supabase
          .from('applications')
          .select('*')
          .order('applied_at', { ascending: false })

      if (applicationError) throw applicationError

      const rows = applicationRows || []

      if (rows.length === 0) {
        setApplications([])
        return
      }

      const studentIds = [
        ...new Set(rows.map(item => item.student_id).filter(Boolean)),
      ]

      const jobIds = [
        ...new Set(rows.map(item => item.job_id).filter(Boolean)),
      ]

      const [
        { data: students, error: studentError },
        { data: jobs, error: jobError },
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, full_name, email, department, cgpa, phone')
          .in('id', studentIds),

        supabase
          .from('jobs')
          .select('*')
          .in('id', jobIds),
      ])

      if (studentError) throw studentError
      if (jobError) throw jobError

      const companyIds = [
        ...new Set(
          (jobs || []).map(job => job.company_id).filter(Boolean)
        ),
      ]

      let companies = []

      if (companyIds.length > 0) {
        const { data, error: companyError } = await supabase
          .from('companies')
          .select('*')
          .in('id', companyIds)

        if (companyError) throw companyError
        companies = data || []
      }

      const studentMap = new Map(
        (students || []).map(student => [student.id, student])
      )

      const companyMap = new Map(
        companies.map(company => [company.id, company])
      )

      const jobMap = new Map(
        (jobs || []).map(job => [job.id, job])
      )

      const combined = rows.map(application => {
        const job = jobMap.get(application.job_id)

        return {
          ...application,
          student: studentMap.get(application.student_id) || null,
          job: job || null,
          company: job?.company_id
            ? companyMap.get(job.company_id) || null
            : null,
        }
      })

      setApplications(combined)
    } catch (err) {
      console.error('Applications loading error:', err)
      setError(err.message || 'Unable to load applications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadApplications()
  }, [loadApplications])

  const filteredApplications = useMemo(() => {
    return applications.filter(application => {
      const student = application.student
      const job = application.job
      const company = application.company

      const searchText = search.toLowerCase()

      const matchesSearch = [
        student?.full_name,
        student?.email,
        job?.title,
        company?.name,
        job?.location,
      ].some(value =>
        String(value || '').toLowerCase().includes(searchText)
      )

      const status = application.status || 'applied'

      const matchesStatus =
        statusFilter === 'all' || status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [applications, search, statusFilter])

  const stats = useMemo(() => ({
    total: applications.length,
    applied: applications.filter(
      a => (a.status || 'applied') === 'applied'
    ).length,
    shortlisted: applications.filter(
      a => a.status === 'shortlisted'
    ).length,
    selected: applications.filter(
      a => a.status === 'selected'
    ).length,
    rejected: applications.filter(
      a => a.status === 'rejected'
    ).length,
  }), [applications])

  async function openResume(application) {
    if (!application.resume_path) {
      alert('No resume was attached to this application.')
      return
    }

    setResumeLoading(true)

    try {
      const { data, error } = await supabase.storage
        .from('student-resumes')
        .createSignedUrl(application.resume_path, 60)

      if (error) throw error

      window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      console.error('Resume access error:', err)
      alert(err.message || 'Unable to open this resume.')
    } finally {
      setResumeLoading(false)
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-7">

        {/* Page heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Administration / Applications
            </p>

            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Applications Management
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Monitor and review student job applications.
            </p>
          </div>

          <button
            onClick={loadApplications}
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

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Unable to load applications</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Applications"
            value={stats.total}
            icon={FileText}
            color="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
          />

          <StatCard
            title="Applied"
            value={stats.applied}
            icon={Clock}
            color="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
          />

          <StatCard
            title="Shortlisted"
            value={stats.shortlisted}
            icon={CheckCircle2}
            color="bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400"
          />

          <StatCard
            title="Selected"
            value={stats.selected}
            icon={GraduationCap}
            color="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
          />
        </div>

        {/* Search and filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#172235]">
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search student, email, job or company..."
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
                  {status === 'all' ? 'All Statuses' : formatStatus(status)}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{filteredApplications.length} applications found</span>
            <span>•</span>
            <span>{stats.rejected} rejected</span>
          </div>
        </div>

        {/* Applications table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#172235]">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-700">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              All Applications
            </h2>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <div className="text-center">
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                <p className="mt-3 text-sm text-slate-500">
                  Loading applications...
                </p>
              </div>
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <FileText size={36} className="mx-auto text-slate-300" />

              <h3 className="mt-4 font-semibold text-slate-800 dark:text-white">
                No applications found
              </h3>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Applications will appear here when students apply for jobs.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-[#101828] dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Student</th>
                    <th className="px-5 py-4 font-semibold">Job</th>
                    <th className="px-5 py-4 font-semibold">Applied On</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 text-right font-semibold">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {filteredApplications.map(application => (
                    <tr
                      key={application.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {application.student?.full_name || 'Unknown student'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {application.student?.email || 'No email'}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {application.job?.title || 'Unknown job'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {application.company?.name || 'Company not available'}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {formatDate(application.applied_at)}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${STATUS_STYLES[application.status || 'applied'] || STATUS_STYLES.applied}`}>
                          {formatStatus(application.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedApplication(application)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-600 dark:border-slate-600 dark:text-slate-200"
                        >
                          <Eye size={15} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {/* Application Details Modal */}
        {selectedApplication && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedApplication(null)}
          >
            <div
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#172235]"
              onClick={event => event.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600">
                    Application Details
                  </p>

                  <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                    {selectedApplication.student?.full_name || 'Student details'}
                  </h2>
                </div>

                <button
                  onClick={() => setSelectedApplication(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Student and job details */}
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Email</p>
                  <p className="mt-1 break-all text-sm font-medium text-slate-800 dark:text-white">
                    {selectedApplication.student?.email || 'Not available'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Phone</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-white">
                    {selectedApplication.student?.phone || 'Not available'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Department</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-white">
                    {selectedApplication.student?.department || 'Not available'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">CGPA</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-white">
                    {selectedApplication.student?.cgpa ?? 'Not available'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Job Title</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-white">
                    {selectedApplication.job?.title || 'Not available'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Company</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-white">
                    {selectedApplication.company?.name || 'Not available'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Applied Date</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-white">
                    {formatDate(selectedApplication.applied_at)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Application Status</p>
                  <p className="mt-1 text-sm font-semibold text-blue-600">
                    {formatStatus(selectedApplication.status)}
                  </p>
                </div>
              </div>

              {/* Cover letter */}
              <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Cover Letter
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {selectedApplication.cover_letter || 'No cover letter submitted.'}
                </p>
              </div>

              {/* Resume and close buttons */}
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => openResume(selectedApplication)}
                  disabled={
                    resumeLoading || !selectedApplication.resume_path
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FileText size={17} />
                  {resumeLoading ? 'Opening...' : 'View Resume'}
                  <ExternalLink size={15} />
                </button>

                <button
                  onClick={() => setSelectedApplication(null)}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}