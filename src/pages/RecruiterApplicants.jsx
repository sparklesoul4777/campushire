import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Users,
  FileText,
  RefreshCw,
  Filter,
  GraduationCap,
  BriefcaseBusiness,
  CalendarDays,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react'

import RecruiterLayout from '../components/RecruiterLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

const statusStyles = {
  applied: 'bg-blue-100 text-blue-700',
  under_review: 'bg-amber-100 text-amber-700',
  shortlisted: 'bg-violet-100 text-violet-700',
  selected: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-rose-100 text-rose-700',
}

function StatusBadge({ status }) {
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
      statusStyles[status] || 'bg-slate-100 text-slate-700'
    }`}>
      {(status || 'applied').replaceAll('_', ' ')}
    </span>
  )
}

export default function RecruiterApplicants() {
  const { user } = useAuth()

  const [applicants, setApplicants] = useState([])
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [selectedJob, setSelectedJob] = useState('all')
  const [actionLoading, setActionLoading] = useState(null)

  const loadApplicants = async () => {
    if (!user) return

    setLoading(true)
    setError('')

    // Get recruiter's jobs
    const { data: jobData, error: jobError } = await supabase
      .from('jobs')
      .select('id, title, status')
      .eq('recruiter_id', user.id)

    if (jobError) {
      setError(jobError.message)
      setLoading(false)
      return
    }

    const recruiterJobs = jobData || []
    setJobs(recruiterJobs)

    if (recruiterJobs.length === 0) {
      setApplicants([])
      setLoading(false)
      return
    }

    const jobIds = recruiterJobs.map((job) => job.id)

    // Get applications for recruiter's jobs
    const { data: applicationData, error: applicationError } =
      await supabase
        .from('applications')
        .select('*')
        .in('job_id', jobIds)
        .order('applied_at', { ascending: false })

    if (applicationError) {
      setError(applicationError.message)
      setLoading(false)
      return
    }

    const applicationList = applicationData || []
    const studentIds = [
      ...new Set(applicationList.map((app) => app.student_id)),
    ]

    let studentMap = {}

    if (studentIds.length > 0) {
      const { data: students, error: studentError } = await supabase
        .from('profiles')
        .select('id, full_name, email, department, cgpa, skills, phone')
        .in('id', studentIds)

      if (studentError) {
        console.error('Student profile error:', studentError.message)
      } else {
        studentMap = Object.fromEntries(
          (students || []).map((student) => [student.id, student])
        )
      }
    }

    const jobMap = Object.fromEntries(
      recruiterJobs.map((job) => [job.id, job])
    )

    const combined = applicationList.map((application) => ({
      ...application,
      student: studentMap[application.student_id] || null,
      job: jobMap[application.job_id] || null,
    }))

    setApplicants(combined)
    setLoading(false)
  }

  useEffect(() => {
    loadApplicants()
  }, [user])

  const filteredApplicants = useMemo(() => {
    return applicants.filter((application) => {
      const student = application.student
      const job = application.job

      const searchText = search.toLowerCase()

      const matchesSearch =
        student?.full_name?.toLowerCase().includes(searchText) ||
        student?.email?.toLowerCase().includes(searchText) ||
        job?.title?.toLowerCase().includes(searchText)

      const matchesStatus =
        filter === 'all' || application.status === filter

      const matchesJob =
        selectedJob === 'all' || application.job_id === selectedJob

      return matchesSearch && matchesStatus && matchesJob
    })
  }, [applicants, search, filter, selectedJob])

  const stats = {
    total: applicants.length,
    shortlisted: applicants.filter(
      (app) => app.status === 'shortlisted'
    ).length,
    selected: applicants.filter(
      (app) => app.status === 'selected'
    ).length,
    rejected: applicants.filter(
      (app) => app.status === 'rejected'
    ).length,
  }
  // Update application status
  const updateApplicationStatus = async (applicationId, newStatus) => {
    setActionLoading(applicationId)

    const { error } = await supabase
      .from('applications')
      .update({ status: newStatus })
      .eq('id', applicationId)

    if (error) {
      alert(error.message)
    } else {
      await loadApplicants()
    }

    setActionLoading(null)
  }

  // Open submitted resume securely
  const openResume = async (resumePath) => {
    if (!resumePath) {
      alert('No resume was submitted for this application.')
      return
    }

    const { data, error } = await supabase.storage
      .from('student-resumes')
      .createSignedUrl(resumePath, 60)

    if (error) {
      alert(`Unable to open resume: ${error.message}`)
      return
    }

    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  return (
    <RecruiterLayout>
      <div className="space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Applicants
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Review candidates and manage your recruitment process.
            </p>
          </div>

          <button
            onClick={loadApplicants}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Applicants', value: stats.total, icon: Users },
            { label: 'Shortlisted', value: stats.shortlisted, icon: CheckCircle },
            { label: 'Selected', value: stats.selected, icon: GraduationCap },
            { label: 'Rejected', value: stats.rejected, icon: XCircle },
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate or job..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          >
            <option value="all">All Statuses</option>
            <option value="applied">Applied</option>
            <option value="under_review">Under Review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="selected">Selected</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={selectedJob}
            onChange={(e) => setSelectedJob(e.target.value)}
            className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          >
            <option value="all">All Job Openings</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 text-red-700 border border-red-200">
            {error}
          </div>
        )}

        {/* Applicants List */}
        {loading ? (
          <div className="text-center py-16 text-slate-500">
            Loading applicants...
          </div>
        ) : filteredApplicants.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center py-16 px-6">
            <Users size={42} className="mx-auto text-slate-400" />

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-4">
              No applicants found
            </h3>

            <p className="text-sm text-slate-500 mt-2">
              Applicants will appear here when students apply for your jobs.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredApplicants.map((application) => {
              const student = application.student
              const job = application.job

              return (
                <div
                  key={application.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">

                    {/* Student Details */}
                    <div className="flex gap-4 flex-1">
                      <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-700 dark:text-blue-300 font-bold text-lg shrink-0">
                        {student?.full_name?.charAt(0)?.toUpperCase() || '?'}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                            {student?.full_name || 'Student'}
                          </h3>

                          <StatusBadge status={application.status} />
                        </div>

                        <p className="text-sm text-slate-500 mt-1 break-all">
                          {student?.email || 'Email unavailable'}
                        </p>

                        <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3 text-sm text-slate-500">
                          <span className="flex items-center gap-1.5">
                            <GraduationCap size={16} />
                            {student?.department || 'Department unavailable'}
                          </span>

                          <span>
                            CGPA: {student?.cgpa ?? 'Not provided'}
                          </span>

                          <span className="flex items-center gap-1.5">
                            <BriefcaseBusiness size={15} />
                            {job?.title || 'Job unavailable'}
                          </span>

                          <span className="flex items-center gap-1.5">
                            <CalendarDays size={15} />
                            {application.applied_at
                              ? new Date(application.applied_at).toLocaleDateString()
                              : 'Date unavailable'}
                          </span>
                        </div>

                        {student?.skills && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {(Array.isArray(student.skills)
                              ? student.skills
                              : student.skills.split(',')
                            ).map((skill, index) => (
                              <span
                                key={`${skill}-${index}`}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs"
                              >
                                {skill.trim()}
                              </span>
                            ))}
                          </div>
                        )}

                        {application.cover_letter && (
                          <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                            <p className="text-xs font-semibold text-slate-500 mb-1">
                              COVER LETTER
                            </p>
                            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                              {application.cover_letter}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap lg:flex-col gap-2 lg:min-w-44">
                      <button
                        onClick={() => openResume(application.resume_path)}
                        className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-sm"
                      >
                        <FileText size={16} />
                        View Resume
                      </button>

                      <select
                        value={application.status || 'applied'}
                        disabled={actionLoading === application.id}
                        onChange={(e) =>
                          updateApplicationStatus(
                            application.id,
                            e.target.value
                          )
                        }
                        className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-white text-sm disabled:opacity-50"
                      >
                        <option value="applied">Applied</option>
                        <option value="under_review">Under Review</option>
                        <option value="shortlisted">Shortlisted</option>
                        <option value="selected">Selected</option>
                        <option value="rejected">Rejected</option>
                      </select>

                      {actionLoading === application.id && (
                        <span className="text-xs text-slate-500 text-center">
                          Updating...
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </RecruiterLayout>
  )
}