import { useEffect, useState } from 'react'
import {
  Users,
  Building2,
  BriefcaseBusiness,
  FileText,
  Clock,
  RefreshCw,
  TrendingUp,
  ArrowUpRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const initialStats = {
  students: 0,
  recruiters: 0,
  jobs: 0,
  applications: 0,
  pendingRequests: 0,
}

const statCards = [
  {
    key: 'students',
    label: 'Total Students',
    icon: Users,
    color: 'blue',
    description: 'Registered student accounts',
  },
  {
    key: 'recruiters',
    label: 'Total Recruiters',
    icon: Building2,
    color: 'violet',
    description: 'Approved recruiter accounts',
  },
  {
    key: 'jobs',
    label: 'Total Jobs',
    icon: BriefcaseBusiness,
    color: 'emerald',
    description: 'All job records',
  },
  {
    key: 'applications',
    label: 'Applications',
    icon: FileText,
    color: 'orange',
    description: 'Total student applications',
  },
]

const colorStyles = {
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  orange: 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400',
}

export default function AdminDashboard() {
  const { profile, profileLoading } = useAuth()

  const [stats, setStats] = useState(initialStats)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDashboard() {
    setLoading(true)
    setError('')

    try {
      const results = await Promise.all([
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'student'),

        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'recruiter'),

        supabase
          .from('jobs')
          .select('*', { count: 'exact', head: true }),

        supabase
          .from('applications')
          .select('*', { count: 'exact', head: true }),

        supabase
          .from('recruiter_requests')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'pending'),
      ])

      const failed = results.find(result => result.error)

      if (failed) {
        throw new Error(failed.error.message)
      }

      setStats({
        students: results[0].count ?? 0,
        recruiters: results[1].count ?? 0,
        jobs: results[2].count ?? 0,
        applications: results[3].count ?? 0,
        pendingRequests: results[4].count ?? 0,
      })
    } catch (err) {
      console.error('Admin dashboard error:', err)
      setError(err.message || 'Unable to load dashboard statistics.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!profileLoading && profile?.role === 'admin') {
      loadDashboard()
    }
  }, [profileLoading, profile?.role])

  if (profileLoading) {
    return (
      <AdminLayout>
        <div className="py-20 text-center text-sm text-slate-500">
          Loading administrator account...
        </div>
      </AdminLayout>
    )
  }

  if (profile?.role !== 'admin') {
    return (
      <AdminLayout>
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900 dark:bg-[#172235]">
          <ShieldCheck className="mx-auto mb-3 text-red-500" size={36} />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Administrator access required
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            This account does not have administrator permissions.
          </p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-7">

        {/* Page heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
              <ShieldCheck size={15} />
              Campus Administration
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Admin Overview
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Monitor students, recruiters and placement activities.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#172235] dark:text-slate-200"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh Data
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">Unable to load statistics</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map(item => {
            const Icon = item.icon

            return (
              <div
                key={item.key}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#172235]"
              >
                <div className="flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${colorStyles[item.color]}`}>
                    <Icon size={21} />
                  </div>

                  <ArrowUpRight size={18} className="text-slate-300" />
                </div>

                <p className="mt-5 text-sm font-medium text-slate-500 dark:text-slate-400">
                  {item.label}
                </p>

                <p className="mt-1 text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {loading ? '—' : stats[item.key].toLocaleString('en-IN')}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  {item.description}
                </p>
              </div>
            )
          })}
        </div>

        {/* Pending recruiter approvals */}
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-lg shadow-blue-600/10 lg:col-span-2">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-100">
                  <Clock size={17} />
                  Recruiter Approvals
                </div>

                <h2 className="mt-5 text-4xl font-extrabold tabular-nums">
                  {loading ? '—' : stats.pendingRequests}
                </h2>

                <p className="mt-2 text-sm text-blue-100">
                  Recruiter requests waiting for admin review
                </p>
              </div>

              <div className="rounded-2xl bg-white/15 p-3">
                <Building2 size={27} />
              </div>
            </div>

            <button
              onClick={() => window.location.assign('/admin/recruiters')}
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50"
            >
              Review Recruiters
              <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#172235]">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <TrendingUp size={22} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
              Placement Analytics
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Explore application activity and placement statistics across your institution.
            </p>

            <button
              onClick={() => window.location.assign('/admin/reports')}
              className="mt-5 text-sm font-bold text-blue-600 hover:text-blue-700"
            >
              Explore Reports →
            </button>
          </div>
        </div>

        {/* Management overview */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Management Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage the core areas of CampusHire.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                title: 'Student Database',
                description: 'View student profiles and academic information.',
                icon: Users,
                path: '/admin/students',
              },
              {
                title: 'Recruiter Management',
                description: 'Review company accounts and approval requests.',
                icon: Building2,
                path: '/admin/recruiters',
              },
              {
                title: 'Application Tracking',
                description: 'Monitor applications across all job openings.',
                icon: FileText,
                path: '/admin/applications',
              },
              {
                title: 'Job Monitoring',
                description: 'Review and monitor job postings.',
                icon: BriefcaseBusiness,
                path: '/admin/jobs',
              },
            ].map(item => {
              const Icon = item.icon

              return (
                <button
                  key={item.title}
                  onClick={() => window.location.assign(item.path)}
                  className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg dark:border-slate-800 dark:bg-[#172235] dark:hover:border-blue-700"
                >
                  <Icon size={22} className="text-blue-600" />

                  <h3 className="mt-4 font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                    {item.description}
                  </p>
                </button>
              )
            })}
          </div>
        </section>

      </div>
    </AdminLayout>
  )
}