import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  BriefcaseBusiness,
  Users,
  UserCheck,
  Radio,
  Plus,
  ArrowUpRight,
  MapPin,
  CalendarDays,
  LoaderCircle,
  RefreshCw,
  AlertCircle,
  FileText,
  Building2,
  ChevronRight,
} from 'lucide-react'

import RecruiterLayout from '../components/RecruiterLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

const initialStats = {
  totalJobs: 0,
  activeJobs: 0,
  totalApplications: 0,
  shortlisted: 0,
}

function StatCard({ title, value, description, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-[#172235]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <h3 className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">
            {value}
          </h3>
        </div>

        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
          <Icon size={23} />
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  )
}

function StatusBadge({ status }) {
  const styles = {
    applied: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    under_review: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    shortlisted: 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    selected: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    rejected: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  }

  const label = (status || 'applied')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, char => char.toUpperCase())

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status] || styles.applied}`}>
      {label}
    </span>
  )
}

export default function RecruiterDashboard() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [stats, setStats] = useState(initialStats)
  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [companyName, setCompanyName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user?.id) {
      loadDashboard()
    }
  }, [user?.id])

  async function loadDashboard() {
    setLoading(true)
    setError('')

    try {
      // 1. Fetch jobs created by this recruiter
      const { data: jobData, error: jobError } = await supabase
        .from('jobs')
        .select('id, title, job_type, location, status, deadline, created_at')
        .eq('recruiter_id', user.id)
        .order('created_at', { ascending: false })

      if (jobError) throw jobError

      const recruiterJobs = jobData || []
      const jobIds = recruiterJobs.map(job => job.id)

      // 2. Fetch applications received for these jobs
      let applicationData = []

      if (jobIds.length > 0) {
        const { data, error: applicationError } = await supabase
          .from('applications')
          .select('id, student_id, job_id, status, applied_at')
          .in('job_id', jobIds)
          .order('applied_at', { ascending: false })

        if (applicationError) throw applicationError

        applicationData = data || []
      }

      // 3. Fetch student names
      const studentIds = [
        ...new Set(applicationData.map(item => item.student_id)),
      ]

      let students = []

      if (studentIds.length > 0) {
        const { data, error: studentError } = await supabase
          .from('profiles')
          .select('id, full_name, department, cgpa')
          .in('id', studentIds)

        if (studentError) throw studentError

        students = data || []
      }

      const studentMap = Object.fromEntries(
        students.map(student => [student.id, student])
      )

      const jobMap = Object.fromEntries(
        recruiterJobs.map(job => [job.id, job])
      )

      const recentApplications = applicationData
        .slice(0, 5)
        .map(application => ({
          ...application,
          student: studentMap[application.student_id] || null,
          job: jobMap[application.job_id] || null,
        }))

      // 4. Fetch company information
      const { data: companyData, error: companyError } = await supabase
        .from('companies')
        .select('name')
        .eq('recruiter_id', user.id)
        .maybeSingle()

      if (companyError) throw companyError

      // 5. Calculate dashboard statistics
      setStats({
        totalJobs: recruiterJobs.length,
        activeJobs: recruiterJobs.filter(
          job => job.status === 'published'
        ).length,
        totalApplications: applicationData.length,
        shortlisted: applicationData.filter(
          item => item.status === 'shortlisted'
        ).length,
      })

      setJobs(recruiterJobs.slice(0, 5))
      setApplications(recentApplications)
      setCompanyName(companyData?.name || '')

    } catch (err) {
      console.error('Recruiter dashboard error:', err)
      setError(err.message || 'Unable to load recruiter dashboard.')
    } finally {
      setLoading(false)
    }
  }

  const recruiterName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    'Recruiter'

  if (loading) {
    return (
      <RecruiterLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center">
          <LoaderCircle size={35} className="animate-spin text-blue-600" />
          <p className="mt-4 text-sm text-slate-500">
            Loading your recruitment dashboard...
          </p>
        </div>
      </RecruiterLayout>
    )
  }
  return (
    <RecruiterLayout>
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Welcome Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Recruiter Workspace
            </p>

            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Welcome back, {recruiterName.split(' ')[0]}!
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Here's what's happening with your recruitment activities.
            </p>

            {companyName && (
              <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                <Building2 size={16} />
                {companyName}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={loadDashboard}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#172235] dark:text-slate-200"
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <button
              onClick={() => navigate('/recruiter/jobs/new')}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700"
            >
              <Plus size={18} />
              Post a Job
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-900/20 dark:text-red-300">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Dashboard loading failed</p>
              <p className="mt-1">{error}</p>
              <button
                onClick={loadDashboard}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Jobs"
            value={stats.totalJobs}
            description="All jobs posted by you"
            icon={BriefcaseBusiness}
            color="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
          />

          <StatCard
            title="Active Jobs"
            value={stats.activeJobs}
            description="Currently published openings"
            icon={Radio}
            color="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
          />

          <StatCard
            title="Applications"
            value={stats.totalApplications}
            description="Applications received"
            icon={Users}
            color="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300"
          />

          <StatCard
            title="Shortlisted"
            value={stats.shortlisted}
            description="Candidates shortlisted"
            icon={UserCheck}
            color="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
          />
        </div>

        {/* Jobs and Applications */}
        <div className="grid gap-6 xl:grid-cols-2">

          {/* Recent Jobs */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#172235]">

            <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-700">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Recent Job Openings
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your latest job postings
                </p>
              </div>

              <button
                onClick={() => navigate('/recruiter/jobs')}
                className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                View all <ArrowUpRight size={16} />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-700">
              {jobs.length > 0 ? (
                jobs.map(job => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between gap-4 p-5 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {job.title}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin size={13} />
                          {job.location || 'Location not specified'}
                        </span>

                        <span className="flex items-center gap-1">
                          <BriefcaseBusiness size={13} />
                          {job.job_type || 'Full-time'}
                        </span>
                      </div>

                      {job.deadline && (
                        <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                          <CalendarDays size={13} />
                          Deadline: {new Date(job.deadline).toLocaleDateString()}
                        </p>
                      )}
                    </div>

                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                      job.status === 'published'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                        : job.status === 'draft'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}>
                      {job.status}
                    </span>
                  </div>
                ))
              ) : (
                <div className="px-5 py-12 text-center">
                  <BriefcaseBusiness
                    size={35}
                    className="mx-auto text-slate-300"
                  />
                  <p className="mt-3 font-semibold text-slate-700 dark:text-white">
                    No jobs posted yet
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Create your first job opening.
                  </p>
                  <button
                    onClick={() => navigate('/recruiter/jobs/new')}
                    className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Create Job
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Recent Applications */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#172235]">

            <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-700">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Recent Applications
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Latest students applying to your jobs
                </p>
              </div>

              <button
                onClick={() => navigate('/recruiter/applicants')}
                className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                View all <ArrowUpRight size={16} />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-700">
              {applications.length > 0 ? (
                applications.map(application => (
                  <div
                    key={application.id}
                    className="flex items-center gap-3 p-5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                      {application.student?.full_name
                        ?.split(' ')
                        .map(part => part[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase() || 'ST'}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {application.student?.full_name || 'Student'}
                      </h3>

                      <p className="mt-1 truncate text-xs text-slate-500">
                        {application.job?.title || 'Job application'}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {application.student?.department || 'Department unavailable'}
                        {application.student?.cgpa != null &&
                          ` · CGPA ${application.student.cgpa}`}
                      </p>
                    </div>

                    <StatusBadge status={application.status} />
                  </div>
                ))
              ) : (
                <div className="px-5 py-12 text-center">
                  <FileText
                    size={35}
                    className="mx-auto text-slate-300"
                  />
                  <p className="mt-3 font-semibold text-slate-700 dark:text-white">
                    No applications yet
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Applications will appear here when students apply.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Application Status Overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-[#172235]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                Recruitment Overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Summary of your hiring activity
              </p>
            </div>

            <Users size={22} className="text-blue-600" />
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-5 dark:bg-[#101828]">
              <p className="text-sm text-slate-500">
                Pending Review
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {applications.length > 0
                  ? stats.totalApplications -
                    stats.shortlisted
                  : 0}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-5 dark:bg-[#101828]">
              <p className="text-sm text-slate-500">
                Shortlisted Candidates
              </p>
              <p className="mt-2 text-2xl font-bold text-purple-600">
                {stats.shortlisted}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-5 dark:bg-[#101828]">
              <p className="text-sm text-slate-500">
                Published Openings
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-600">
                {stats.activeJobs}
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/recruiter/applicants')}
            className="mt-6 flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Manage applicants
            <ChevronRight size={17} />
          </button>
        </section>

      </div>
    </RecruiterLayout>
  )
}