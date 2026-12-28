import { useEffect, useState } from 'react'
import {
  BriefcaseBusiness,
  FileText,
  Bookmark,
  TrendingUp,
  ArrowUpRight,
  Clock3,
  ChevronRight,
  LoaderCircle,
  GraduationCap,
  UserRound,
  RefreshCw,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

const initialStats = {
  jobs: 0,
  applications: 0,
  shortlisted: 0,
  saved: 0,
}

const colorStyles = {
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
}

const statusStyles = {
  applied: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  under_review: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  shortlisted: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400',
  selected: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  rejected: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
}

const formatStatus = status => {
  const labels = {
    applied: 'Applied',
    under_review: 'Under Review',
    shortlisted: 'Shortlisted',
    selected: 'Accepted',
    rejected: 'Rejected',
  }

  return labels[status] || status
}

const formatDate = date => {
  if (!date) return 'Recently'

  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function StatCard({ stat }) {
  const Icon = stat.icon

  return (
    <Link
      to={stat.link}
      className="block rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-[#172235]"
    >
      <div className="flex items-center justify-between">
        <div className={`rounded-xl p-3 ${colorStyles[stat.color]}`}>
          <Icon size={21} />
        </div>

        <ArrowUpRight size={18} className="text-slate-300" />
      </div>

      <p className="mt-5 text-sm font-medium text-slate-500 dark:text-slate-400">
        {stat.title}
      </p>

      <h3 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
        {stat.value}
      </h3>

      <p className="mt-2 text-xs text-slate-400">
        {stat.change}
      </p>
    </Link>
  )
}

export default function Dashboard() {
  const { user, profile } = useAuth()

  const [stats, setStats] = useState(initialStats)
  const [recentApplications, setRecentApplications] = useState([])
  const [profileCompletion, setProfileCompletion] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const studentName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Student'

  const firstName = studentName.trim().split(' ')[0]

  useEffect(() => {
    if (!user?.id) return

    let active = true

    const loadDashboard = async () => {
      setLoading(true)
      setError('')

      try {
        const [
          jobsResult,
          applicationsResult,
          savedResult,
          resumesResult,
        ] = await Promise.all([
          supabase
            .from('jobs')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'published'),

          supabase
            .from('applications')
            .select('id, job_id, status, applied_at')
            .eq('student_id', user.id)
            .order('applied_at', { ascending: false }),

          supabase
            .from('saved_jobs')
            .select('id', { count: 'exact', head: true })
            .eq('student_id', user.id),

          supabase
            .from('student_resumes')
            .select('id')
            .eq('student_id', user.id)
            .limit(1),
        ])

        if (!active) return

        const errors = [
          jobsResult.error,
          applicationsResult.error,
          savedResult.error,
          resumesResult.error,
        ].filter(Boolean)

        if (errors.length > 0) {
          console.error('Dashboard query errors:', errors)
          setError(errors[0].message)
        }

        const applications = applicationsResult.data || []

        const shortlistedCount = applications.filter(
          application => application.status === 'shortlisted'
        ).length

        setStats({
          jobs: jobsResult.count ?? 0,
          applications: applications.length,
          shortlisted: shortlistedCount,
          saved: savedResult.count ?? 0,
        })

        // Load job titles for recent applications
        const recent = applications.slice(0, 5)
        const jobIds = [
          ...new Set(recent.map(application => application.job_id)),
        ]

        let jobs = []

        if (jobIds.length > 0) {
          const { data, error: jobsError } = await supabase
            .from('jobs')
            .select('id, title, location')
            .in('id', jobIds)

          if (jobsError) {
            console.error('Recent job details error:', jobsError)
          }

          jobs = data || []
        }

        if (!active) return

        const enrichedApplications = recent.map(application => ({
          ...application,
          job: jobs.find(job => job.id === application.job_id),
        }))

        setRecentApplications(enrichedApplications)

        // Calculate profile completion
        const requiredFields = [
          profile?.full_name,
          profile?.email || user.email,
          profile?.phone,
          profile?.department,
          profile?.cgpa,
          profile?.skills?.length > 0 ? profile.skills : null,
        ]

        const completedFields = requiredFields.filter(
          field => field !== null &&
            field !== undefined &&
            field !== ''
        ).length

        const resumeUploaded = (resumesResult.data || []).length > 0

        const totalFields = requiredFields.length + 1
        const completed = completedFields + (resumeUploaded ? 1 : 0)

        setProfileCompletion(
          Math.round((completed / totalFields) * 100)
        )
      } catch (err) {
        console.error('Dashboard loading error:', err)

        if (active) {
          setError(err.message || 'Unable to load dashboard.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [user?.id, profile])

  const dashboardStats = [
    {
      title: 'Available Jobs',
      value: stats.jobs,
      change: 'Explore new opportunities',
      icon: BriefcaseBusiness,
      color: 'blue',
      link: '/jobs',
    },
    {
      title: 'Applications',
      value: stats.applications,
      change: 'Track your progress',
      icon: FileText,
      color: 'violet',
      link: '/student/applications',
    },
    {
      title: 'Shortlisted',
      value: stats.shortlisted,
      change: 'Your interview opportunities',
      icon: TrendingUp,
      color: 'emerald',
      link: '/student/applications',
    },
    {
      title: 'Saved Jobs',
      value: stats.saved,
      change: 'Jobs saved for later',
      icon: Bookmark,
      color: 'amber',
      link: '/student/saved-jobs',
    },
  ]

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">

      {/* Welcome section */}
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-6 sm:flex-row sm:items-center sm:p-8 dark:border-slate-800 dark:from-[#172b49] dark:to-[#202747]">

        <div>
          <p className="text-sm font-semibold tracking-wide text-blue-600 dark:text-blue-400">
            STUDENT WORKSPACE
          </p>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Welcome back, {firstName}! 👋
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            Your career journey is moving forward. Explore opportunities,
            track your applications and get ready for your next big step.
          </p>
        </div>

        <Link
          to="/jobs"
          className="flex w-fit shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
        >
          Explore Jobs
          <ArrowUpRight size={17} />
        </Link>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">
              Your Placement Overview
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Your latest placement activity
            </p>
          </div>

          {loading && (
            <LoaderCircle className="animate-spin text-blue-500" size={20} />
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {dashboardStats.map(stat => (
            <StatCard key={stat.title} stat={stat} />
          ))}
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <RefreshCw size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Some dashboard information could not be loaded.</p>
            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Main content */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* Recent applications */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2 dark:border-slate-800 dark:bg-[#172235]">

          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                Recent Applications
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Keep track of your job applications
              </p>
            </div>

            <Link
              to="/student/applications"
              className="flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400"
            >
              View all <ChevronRight size={16} />
            </Link>
          </div>

          <div className="mt-6 space-y-3">

            {loading ? (
              <div className="flex justify-center py-12">
                <LoaderCircle className="animate-spin text-blue-500" size={28} />
              </div>
            ) : recentApplications.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-12 text-center dark:border-slate-700">
                <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
                  <FileText size={26} className="text-slate-400" />
                </div>

                <h3 className="mt-4 font-semibold text-slate-800 dark:text-white">
                  No applications yet
                </h3>

                <p className="mt-2 max-w-xs text-sm text-slate-400">
                  Once you apply for jobs, your application status will appear here.
                </p>

                <Link
                  to="/jobs"
                  className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  Browse available jobs
                </Link>
              </div>
            ) : (
              recentApplications.map(application => (
                <div
                  key={application.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center dark:border-slate-700"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                      <BriefcaseBusiness size={20} />
                    </div>

                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        {application.job?.title || 'Job Application'}
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        {application.job?.location || 'Location not specified'}
                        {' · '}
                        {formatDate(application.applied_at)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${
                      statusStyles[application.status] ||
                      'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {formatStatus(application.status)}
                  </span>
                </div>
              ))
            )}

          </div>
        </div>

        {/* Profile completion */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#172235]">

          <h2 className="font-bold text-slate-900 dark:text-white">
            Profile Overview
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            Your placement readiness
          </p>

          <div className="mt-8 flex flex-col items-center">

            <div
              className="flex h-28 w-28 items-center justify-center rounded-full border-[9px] border-slate-100 dark:border-slate-700"
              style={{
                background: `conic-gradient(#2563eb ${profileCompletion * 3.6}deg, transparent 0deg)`,
                borderRadius: '50%',
              }}
            >
              <div className="flex h-full w-full items-center justify-center rounded-full bg-white dark:bg-[#172235]">
                <span className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                  {profileCompletion}%
                </span>
              </div>
            </div>

            <h3 className="mt-5 font-semibold text-slate-900 dark:text-white">
              {profileCompletion === 100
                ? 'Profile completed!'
                : 'Complete your profile'}
            </h3>

            <p className="mt-2 text-center text-xs leading-5 text-slate-400">
              Add your academic details, skills and resume to improve your placement readiness.
            </p>

            <Link
              to="/profile"
              className="mt-5 w-full rounded-xl bg-blue-50 py-3 text-center text-sm font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20"
            >
              Update Profile
            </Link>
          </div>
        </div>
      </section>

      {/* Recommended jobs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#172235]">

        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">
              Ready for Your Next Opportunity?
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Explore the latest opportunities posted by recruiters.
            </p>
          </div>

          <GraduationCap className="text-blue-500" size={25} />
        </div>

        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-center dark:border-slate-700">

          <div className="rounded-2xl bg-blue-50 p-4 dark:bg-blue-500/10">
            <UserRound size={25} className="text-blue-500" />
          </div>

          <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
            Your next opportunity awaits!
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Find jobs that match your career goals.
          </p>

          <Link
            to="/jobs"
            className="mt-4 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Browse Jobs
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

    </div>
  )
}