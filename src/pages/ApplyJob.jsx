import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BriefcaseBusiness,
  MapPin,
  FileText,
  Send,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react'

import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function ApplyJob() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { profile } = useAuth()

  const [job, setJob] = useState(null)
  const [resumes, setResumes] = useState([])
  const [selectedResume, setSelectedResume] = useState('')
  const [coverLetter, setCoverLetter] = useState('')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let active = true

    async function loadApplicationData() {
      setLoading(true)
      setError('')

      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError || !authData.user) {
        if (active) {
          setError('Please log in to apply for this job.')
          setLoading(false)
        }
        return
      }

      const user = authData.user

      const [jobResult, resumeResult] = await Promise.all([
        supabase
          .from('jobs')
          .select(
            'id, title, description, location, job_type, salary, min_cgpa, eligible_departments, deadline, status'
          )
          .eq('id', id)
          .eq('status', 'published')
          .maybeSingle(),

        supabase
          .from('student_resumes')
          .select('id, title, file_name, file_path, is_default')
          .eq('student_id', user.id)
          .order('is_default', { ascending: false })
          .order('created_at', { ascending: false }),
      ])

      if (!active) return

      if (jobResult.error) {
        setError(jobResult.error.message)
      } else if (!jobResult.data) {
        setError('This job is unavailable or has been closed.')
      } else {
        setJob(jobResult.data)
      }

      if (resumeResult.error) {
        setError(resumeResult.error.message)
      } else {
        const availableResumes = resumeResult.data || []
        setResumes(availableResumes)

        const defaultResume = availableResumes.find(
          resume => resume.is_default
        )

        if (defaultResume) {
          setSelectedResume(defaultResume.id)
        } else if (availableResumes.length > 0) {
          setSelectedResume(availableResumes[0].id)
        }
      }

      setLoading(false)
    }

    loadApplicationData()

    return () => {
      active = false
    }
  }, [id])

  // Only CGPA is considered. Department is not restricted.
  const isEligible = () => {
    if (!job) return false

    if (job.min_cgpa == null || job.min_cgpa === '') {
      return true
    }

    const studentCgpa = profile?.cgpa
    const minimumCgpa = Number(job.min_cgpa)

    if (
      studentCgpa == null ||
      studentCgpa === '' ||
      !Number.isFinite(Number(studentCgpa)) ||
      !Number.isFinite(minimumCgpa)
    ) {
      return false
    }

    return Number(studentCgpa) >= minimumCgpa
  }

  // Compare date-only values using local calendar dates.
  const isJobExpired = () => {
    if (!job?.deadline) return false

    const now = new Date()
    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-')

    return job.deadline < today
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')

    if (isJobExpired()) {
      setError('The application deadline for this job has passed.')
      return
    }

    if (!isEligible()) {
      setError(
        'Your CGPA does not meet the minimum requirement for this job. Please check your profile.'
      )
      return
    }

    if (!selectedResume) {
      setError('Please select a resume before applying.')
      return
    }

    const selected = resumes.find(
      resume => resume.id === selectedResume
    )

    if (!selected) {
      setError('Selected resume could not be found. Please select again.')
      return
    }

    setSubmitting(true)

    const { data: authData, error: authError } =
      await supabase.auth.getUser()

    if (authError || !authData.user) {
      setError('Your session has expired. Please log in again.')
      setSubmitting(false)
      return
    }

    const { error: applicationError } = await supabase
      .from('applications')
      .insert({
        student_id: authData.user.id,
        job_id: job.id,
        resume_path: selected.file_path,
        cover_letter: coverLetter.trim() || null,
        status: 'applied',
      })

    if (applicationError) {
      if (applicationError.code === '23505') {
        setError('You have already applied for this job.')
      } else {
        setError(applicationError.message)
      }

      setSubmitting(false)
      return
    }

    setSuccess(true)
    setSubmitting(false)
  }

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <LoaderCircle className="animate-spin text-blue-600" size={35} />
      </div>
    )
  }

  if (error && !job) {
    return (
      <div className="mx-auto max-w-3xl py-16 text-center">
        <AlertCircle className="mx-auto text-red-500" size={40} />

        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          Unable to load application
        </h2>

        <p className="mt-2 text-sm text-slate-500">{error}</p>

        <button
          onClick={() => navigate('/jobs')}
          className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
        >
          Back to Jobs
        </button>
      </div>
    )
  }

  if (success) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm dark:border-emerald-900 dark:bg-[#172235]">
        <CheckCircle2 className="mx-auto text-emerald-500" size={55} />

        <h1 className="mt-5 text-2xl font-bold text-slate-900 dark:text-white">
          Application Submitted!
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
          Your application for {job.title} has been submitted successfully.
          You can track its progress in My Applications.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            onClick={() => navigate('/student/applications')}
            className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            View My Applications
          </button>

          <button
            onClick={() => navigate('/jobs')}
            className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-white"
          >
            Browse More Jobs
          </button>
        </div>
      </div>
    )
  }

  const eligible = isEligible()
  const expired = isJobExpired()
  const canApply = eligible && !expired

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button
        onClick={() => navigate(`/jobs/${job.id}`)}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft size={18} />
        Back to Job Details
      </button>

      <div>
        <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">
          APPLICATION / SUBMISSION
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
          Apply for this Job
        </h1>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Review the opportunity and submit your application.
        </p>
      </div>

      {/* Job Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#172235]">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10">
            <BriefcaseBusiness size={25} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {job.title}
            </h2>

            <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <MapPin size={15} />
                {job.location || 'Location not specified'}
              </span>

              <span className="flex items-center gap-1 capitalize">
                <GraduationCap size={15} />
                {job.job_type?.replace(/_/g, ' ')}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {job.description}
        </p>
      </section>

      {/* Application Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#172235]"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Your Application
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Select the resume you want to share with the recruiter.
          </p>
        </div>

        {/* Resume Selection */}
        <div>
          <label className="mb-3 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Select Resume <span className="text-red-500">*</span>
          </label>

          {resumes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
              <FileText className="mx-auto text-slate-400" size={35} />

              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-white">
                No resumes available
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Add a resume to your Resume Library before applying.
              </p>

              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Open Resume Library
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {resumes.map(resume => (
                <label
                  key={resume.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                    selectedResume === resume.id
                      ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-500/10'
                      : 'border-slate-200 hover:border-blue-300 dark:border-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="resume"
                    value={resume.id}
                    checked={selectedResume === resume.id}
                    onChange={() => setSelectedResume(resume.id)}
                    className="h-4 w-4 accent-blue-600"
                  />

                  <FileText className="shrink-0 text-blue-600" size={22} />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">
                      {resume.title}
                    </p>

                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {resume.file_name}
                    </p>
                  </div>

                  {resume.is_default && (
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                      Default
                    </span>
                  )}
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Cover Letter */}
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
            Cover Letter
            <span className="ml-2 font-normal text-slate-400">
              (Optional)
            </span>
          </label>

          <textarea
            value={coverLetter}
            onChange={e => setCoverLetter(e.target.value)}
            rows={6}
            maxLength={3000}
            placeholder="Introduce yourself and explain why you are suitable for this role..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101828] dark:text-white"
          />

          <p className="mt-1 text-right text-xs text-slate-400">
            {coverLetter.length}/3000
          </p>
        </div>

        {/* Eligibility */}
        <div
          className={`rounded-xl p-4 ${
            expired
              ? 'bg-red-50 dark:bg-red-500/10'
              : eligible
                ? 'bg-emerald-50 dark:bg-emerald-500/10'
                : 'bg-amber-50 dark:bg-amber-500/10'
          }`}
        >
          <p className="text-sm font-semibold text-slate-800 dark:text-white">
            {expired
              ? 'The application deadline for this job has passed.'
              : eligible
                ? 'You meet the minimum CGPA requirement. All departments are eligible to apply.'
                : 'Your CGPA does not meet the minimum requirement, or your CGPA is missing from your profile.'}
          </p>

          {job.min_cgpa != null && (
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Minimum required CGPA: {job.min_cgpa}
              {profile?.cgpa != null && ` | Your CGPA: ${profile.cgpa}`}
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 dark:border-slate-700 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate(`/jobs/${job.id}`)}
            className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-white"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              submitting ||
              resumes.length === 0 ||
              !selectedResume ||
              !canApply
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                Submit Application
                <Send size={17} />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}