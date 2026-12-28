import { useEffect, useState } from 'react'
import {
  BriefcaseBusiness,
  Users,
  CheckCircle,
  TrendingUp,
  RefreshCw,
  Target,
  CalendarDays,
  Award,
  BarChart3,
} from 'lucide-react'

import RecruiterLayout from '../components/RecruiterLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

const statusColors = {
  applied: '#3B82F6',
  under_review: '#F59E0B',
  shortlisted: '#8B5CF6',
  selected: '#10B981',
  rejected: '#EF4444',
}

const monthNames = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

export default function RecruiterAnalytics() {
  const { user } = useAuth()

  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAnalytics = async () => {
    if (!user) return

    setLoading(true)
    setError('')

    // Fetch recruiter's jobs
    const { data: jobData, error: jobError } = await supabase
      .from('jobs')
      .select('id, title, status, created_at, job_type')
      .eq('recruiter_id', user.id)
      .order('created_at', { ascending: false })

    if (jobError) {
      setError(jobError.message)
      setLoading(false)
      return
    }

    const recruiterJobs = jobData || []
    setJobs(recruiterJobs)

    // Fetch applications for recruiter's jobs
    if (recruiterJobs.length === 0) {
      setApplications([])
      setLoading(false)
      return
    }

    const jobIds = recruiterJobs.map((job) => job.id)

    const { data: applicationData, error: applicationError } =
      await supabase
        .from('applications')
        .select('id, job_id, status, applied_at')
        .in('job_id', jobIds)
        .order('applied_at', { ascending: true })

    if (applicationError) {
      setError(applicationError.message)
      setLoading(false)
      return
    }

    setApplications(applicationData || [])
    setLoading(false)
  }

  useEffect(() => {
    loadAnalytics()
  }, [user])

  // Job statistics
  const totalJobs = jobs.length

  const publishedJobs = jobs.filter(
    (job) => job.status === 'published'
  ).length

  const closedJobs = jobs.filter(
    (job) => job.status === 'closed'
  ).length

  const draftJobs = jobs.filter(
    (job) => job.status === 'draft'
  ).length

  // Application statistics
  const totalApplications = applications.length

  const shortlisted = applications.filter(
    (app) => app.status === 'shortlisted'
  ).length

  const selected = applications.filter(
    (app) => app.status === 'selected'
  ).length

  const rejected = applications.filter(
    (app) => app.status === 'rejected'
  ).length

  const underReview = applications.filter(
    (app) => app.status === 'under_review'
  ).length

  const selectionRate = totalApplications
    ? ((selected / totalApplications) * 100).toFixed(1)
    : '0.0'

  const shortlistRate = totalApplications
    ? ((shortlisted / totalApplications) * 100).toFixed(1)
    : '0.0'

  // Status breakdown
  const applicationStatuses = [
    { label: 'Applied', value: applications.filter(a => a.status === 'applied').length, color: statusColors.applied },
    { label: 'Under Review', value: underReview, color: statusColors.under_review },
    { label: 'Shortlisted', value: shortlisted, color: statusColors.shortlisted },
    { label: 'Selected', value: selected, color: statusColors.selected },
    { label: 'Rejected', value: rejected, color: statusColors.rejected },
  ]

  // Job performance
  const jobPerformance = jobs.map((job) => ({
    ...job,
    applicationCount: applications.filter(
      (app) => app.job_id === job.id
    ).length,
    selectedCount: applications.filter(
      (app) => app.job_id === job.id && app.status === 'selected'
    ).length,
  })).sort((a, b) => b.applicationCount - a.applicationCount)

  // Last 6 months
  const now = new Date()

  const monthlyTrends = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - (5 - index),
      1
    )

    const count = applications.filter((app) => {
      if (!app.applied_at) return false

      const appliedDate = new Date(app.applied_at)

      return (
        appliedDate.getMonth() === date.getMonth() &&
        appliedDate.getFullYear() === date.getFullYear()
      )
    }).length

    return {
      month: monthNames[date.getMonth()],
      count,
    }
  })

  const maxMonthlyApplications = Math.max(
    ...monthlyTrends.map((item) => item.count),
    1
  )
  const StatCard = ({ title, value, subtitle, icon: Icon, color }) => (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mt-2">
            {value}
          </h2>
          <p className="text-xs text-slate-500 mt-2">{subtitle}</p>
        </div>
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  )

  return (
    <RecruiterLayout>
      <div className="space-y-7">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Recruitment Analytics
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Understand your hiring performance with real-time insights.
            </p>
          </div>

          <button
            onClick={loadAnalytics}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            Refresh Analytics
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 text-red-700 border border-red-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-slate-500">
            Loading recruitment analytics...
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard
                title="Total Jobs"
                value={totalJobs}
                subtitle={`${publishedJobs} currently published`}
                icon={BriefcaseBusiness}
                color="bg-blue-50 text-blue-600"
              />

              <StatCard
                title="Total Applicants"
                value={totalApplications}
                subtitle="Applications received"
                icon={Users}
                color="bg-violet-50 text-violet-600"
              />

              <StatCard
                title="Selected Candidates"
                value={selected}
                subtitle={`${selectionRate}% selection rate`}
                icon={CheckCircle}
                color="bg-emerald-50 text-emerald-600"
              />

              <StatCard
                title="Shortlisted"
                value={shortlisted}
                subtitle={`${shortlistRate}% shortlist rate`}
                icon={Target}
                color="bg-amber-50 text-amber-600"
              />
            </div>

            {/* Job Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                <h2 className="font-bold text-lg text-slate-900 dark:text-white">
                  Job Overview
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Distribution of your job postings
                </p>

                <div className="space-y-5 mt-7">
                  {[
                    { label: 'Published', value: publishedJobs, color: 'bg-emerald-500' },
                    { label: 'Drafts', value: draftJobs, color: 'bg-amber-500' },
                    { label: 'Closed', value: closedJobs, color: 'bg-rose-500' },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-slate-600 dark:text-slate-300">
                          {item.label}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {item.value}
                        </span>
                      </div>

                      <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${item.color} rounded-full transition-all`}
                          style={{
                            width: `${totalJobs ? (item.value / totalJobs) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-7 pt-5 border-t border-slate-100 dark:border-slate-800 flex justify-between">
                  <span className="text-sm text-slate-500">Total job openings</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {totalJobs}
                  </span>
                </div>
              </div>

              {/* Application Status */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                <h2 className="font-bold text-lg text-slate-900 dark:text-white">
                  Application Status
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Current candidate pipeline
                </p>

                <div className="space-y-5 mt-7">
                  {applicationStatuses.map((item) => (
                    <div key={item.label}>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-slate-600 dark:text-slate-300">
                          {item.label}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {item.value}
                        </span>
                      </div>

                      <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${totalApplications ? (item.value / totalApplications) * 100 : 0}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Monthly Trends */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
              <div className="flex items-center gap-2">
                <TrendingUp className="text-blue-600" size={21} />
                <h2 className="font-bold text-lg text-slate-900 dark:text-white">
                  Monthly Application Trends
                </h2>
              </div>

              <p className="text-sm text-slate-500 mt-1">
                Applications received over the last six calendar months.
              </p>

              <div className="flex items-end justify-between gap-3 h-56 mt-8">
                {monthlyTrends.map((item) => (
                  <div
                    key={item.month}
                    className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {item.count}
                    </span>

                    <div className="w-full max-w-16 flex-1 flex items-end">
                      <div
                        className="w-full bg-blue-500 hover:bg-blue-600 rounded-t-lg transition-all"
                        style={{
                          height: `${Math.max(
                            (item.count / maxMonthlyApplications) * 100,
                            item.count > 0 ? 8 : 0
                          )}%`,
                        }}
                      />
                    </div>

                    <span className="text-xs text-slate-500">
                      {item.month}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Performing Jobs */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
              <div className="flex items-center gap-2">
                <Award className="text-amber-500" size={21} />
                <h2 className="font-bold text-lg text-slate-900 dark:text-white">
                  Top Performing Jobs
                </h2>
              </div>

              <p className="text-sm text-slate-500 mt-1">
                Job openings ranked by applications received.
              </p>

              {jobPerformance.length === 0 ? (
                <p className="text-center text-slate-500 py-10">
                  No job performance data available yet.
                </p>
              ) : (
                <div className="overflow-x-auto mt-5">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-3 pr-4">Job Title</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Applications</th>
                        <th className="py-3 px-4">Selected</th>
                        <th className="py-3 pl-4">Performance</th>
                      </tr>
                    </thead>

                    <tbody>
                      {jobPerformance.slice(0, 10).map((job) => (
                        <tr
                          key={job.id}
                          className="border-b border-slate-100 dark:border-slate-800 last:border-0"
                        >
                          <td className="py-4 pr-4 font-semibold text-slate-900 dark:text-white">
                            {job.title}
                          </td>

                          <td className="py-4 px-4">
                            <span className="capitalize text-xs text-slate-600 dark:text-slate-300">
                              {job.status || 'draft'}
                            </span>
                          </td>

                          <td className="py-4 px-4 font-semibold text-slate-900 dark:text-white">
                            {job.applicationCount}
                          </td>

                          <td className="py-4 px-4 text-emerald-600 font-semibold">
                            {job.selectedCount}
                          </td>

                          <td className="py-4 pl-4">
                            <div className="w-24 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-500 rounded-full"
                                style={{
                                  width: `${totalApplications ? (job.applicationCount / totalApplications) * 100 : 0}%`,
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Recruitment Summary */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white">
              <div className="flex items-center gap-2">
                <BarChart3 size={22} />
                <h2 className="text-lg font-bold">
                  Recruitment Summary
                </h2>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mt-6">
                <div>
                  <p className="text-sm text-blue-100">Under Review</p>
                  <p className="text-2xl font-bold mt-1">{underReview}</p>
                </div>

                <div>
                  <p className="text-sm text-blue-100">Rejected</p>
                  <p className="text-2xl font-bold mt-1">{rejected}</p>
                </div>

                <div>
                  <p className="text-sm text-blue-100">Shortlist Rate</p>
                  <p className="text-2xl font-bold mt-1">{shortlistRate}%</p>
                </div>

                <div>
                  <p className="text-sm text-blue-100">Selection Rate</p>
                  <p className="text-2xl font-bold mt-1">{selectionRate}%</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </RecruiterLayout>
  )
}