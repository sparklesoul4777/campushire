import { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Mail,
  CalendarDays,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import { supabase } from '../lib/supabaseClient'

export default function AdminRecruiters() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [processingId, setProcessingId] = useState(null)
  const [message, setMessage] = useState('')

  async function loadRequests() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('recruiter_requests')
      .select(`
        user_id,
        company_name,
        status,
        submitted_at,
        profiles:user_id (
          full_name,
          email
        )
      `)
      .order('submitted_at', { ascending: false })

    if (error) {
      console.error('Recruiter requests error:', error)
      setError(error.message)
      setRequests([])
    } else {
      setRequests(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadRequests()
  }, [])

  async function reviewRequest(userId, decision) {
    const action = decision === 'approved' ? 'approve' : 'reject'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this recruiter request?`
    )

    if (!confirmed) return

    setProcessingId(userId)
    setMessage('')
    setError('')

    const { error } = await supabase.rpc('review_recruiter_request', {
      p_user_id: userId,
      p_decision: decision,
    })

    if (error) {
      console.error('Recruiter review error:', error)
      setError(error.message)
    } else {
      setMessage(
        decision === 'approved'
          ? 'Recruiter approved successfully. Their account is now promoted.'
          : 'Recruiter request rejected successfully.'
      )

      await loadRequests()
    }

    setProcessingId(null)
  }

  const filteredRequests = useMemo(() => {
    return requests.filter(request => {
      const name = request.profiles?.full_name || ''
      const email = request.profiles?.email || ''
      const company = request.company_name || ''

      const query = search.toLowerCase().trim()

      const matchesSearch =
        !query ||
        name.toLowerCase().includes(query) ||
        email.toLowerCase().includes(query) ||
        company.toLowerCase().includes(query)

      const matchesStatus =
        filter === 'all' || request.status === filter

      return matchesSearch && matchesStatus
    })
  }, [requests, search, filter])

  const pendingCount = requests.filter(
    request => request.status === 'pending'
  ).length

  const approvedCount = requests.filter(
    request => request.status === 'approved'
  ).length

  const rejectedCount = requests.filter(
    request => request.status === 'rejected'
  ).length

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-600">
              Administration / Recruiters
            </p>

            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              Recruiter Management
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Review company registration requests and manage recruiter access.
            </p>
          </div>

          <button
            onClick={loadRequests}
            disabled={loading}
            className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#172235] dark:text-slate-200"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              label: 'Pending Requests',
              value: pendingCount,
              icon: Clock,
              color: 'amber',
            },
            {
              label: 'Approved Recruiters',
              value: approvedCount,
              icon: CheckCircle2,
              color: 'emerald',
            },
            {
              label: 'Rejected Requests',
              value: rejectedCount,
              icon: XCircle,
              color: 'rose',
            },
          ].map(item => {
            const Icon = item.icon

            const colors = {
              amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
              emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
              rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
            }

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#172235]"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {item.label}
                  </p>
                  <div className={`rounded-xl p-3 ${colors[item.color]}`}>
                    <Icon size={21} />
                  </div>
                </div>

                <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {loading ? '—' : item.value}
                </p>
              </div>
            )
          })}
        </div>

        {/* Feedback */}
        {message && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
            <CheckCircle2 size={19} />
            {message}
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={19} />
            <div>
              <p className="font-bold">Operation failed</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row dark:border-slate-800 dark:bg-[#172235]">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search recruiter, email or company..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101828] dark:text-white"
            />
          </div>

          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101828] dark:text-white"
          >
            <option value="all">All Requests</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {/* Requests */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#172235]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                Recruiter Requests
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {loading ? 'Loading...' : `${filteredRequests.length} requests found`}
              </p>
            </div>
            <Building2 className="text-blue-600" size={23} />
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Loading recruiter requests...
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <Building2 size={36} className="mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700 dark:text-slate-200">
                No recruiter requests found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                New recruiter registrations will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRequests.map(request => (
                <div
                  key={request.user_id}
                  className="flex flex-col justify-between gap-5 p-5 lg:flex-row lg:items-center"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                      <Building2 size={23} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-white">
                        {request.company_name}
                      </h3>

                      <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                        {request.profiles?.full_name || 'Name unavailable'}
                      </p>

                      <p className="mt-1 flex items-center gap-2 break-all text-xs text-slate-500">
                        <Mail size={14} />
                        {request.profiles?.email || 'Email unavailable'}
                      </p>

                      <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                        <CalendarDays size={14} />
                        {request.submitted_at
                          ? new Date(request.submitted_at).toLocaleDateString('en-IN')
                          : 'Date unavailable'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${
                      request.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                        : request.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                    }`}>
                      {request.status}
                    </span>

                    {request.status === 'pending' && (
                      <>
                        <button
                          onClick={() => reviewRequest(request.user_id, 'approved')}
                          disabled={processingId === request.user_id}
                          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 size={16} />
                          {processingId === request.user_id ? 'Processing...' : 'Approve'}
                        </button>

                        <button
                          onClick={() => reviewRequest(request.user_id, 'rejected')}
                          disabled={processingId === request.user_id}
                          className="flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:hover:bg-rose-950/30"
                        >
                          <XCircle size={16} />
                          Reject
                        </button>
                      </>
                    )}

                    {request.status === 'approved' && (
                      <span className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
                        <ShieldCheck size={16} />
                        Recruiter access granted
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </AdminLayout>
  )
}