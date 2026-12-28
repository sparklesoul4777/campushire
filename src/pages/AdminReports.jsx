import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  RefreshCw,
  Users,
  BriefcaseBusiness,
  FileText,
  GraduationCap,
  TrendingUp,
  Building2,
  AlertCircle,
  Download,
} from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import { supabase } from '../lib/supabaseClient'

function StatCard({ title, value, subtitle, icon: Icon, color }) {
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

      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {subtitle}
      </p>
    </div>
  )
}

function Bar({ label, value, total, color = 'bg-blue-600' }) {
  const percentage = total > 0
    ? Math.round((value / total) * 100)
    : 0

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-700 dark:text-slate-200">
          {label}
        </span>
        <span className="text-slate-500 dark:text-slate-400">
          {value} ({percentage}%)
        </span>
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

export default function AdminReports() {
  const [students, setStudents] = useState([])
  const [recruiters, setRecruiters] = useState([])
  const [applications, setApplications] = useState([])
  const [jobs, setJobs] = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadReports = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [
        studentResult,
        recruiterResult,
        applicationResult,
        jobResult,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, full_name, department, cgpa')
          .eq('role', 'student'),

        supabase
          .from('profiles')
          .select('id, full_name, email')
          .eq('role', 'recruiter'),

        supabase
          .from('applications')
          .select('id, student_id, job_id, status, applied_at'),

        supabase
          .from('jobs')
          .select('id, title, company_id, status, created_at'),
      ])

      if (studentResult.error) throw studentResult.error
      if (recruiterResult.error) throw recruiterResult.error
      if (applicationResult.error) throw applicationResult.error
      if (jobResult.error) throw jobResult.error

      const studentRows = studentResult.data || []
      const recruiterRows = recruiterResult.data || []
      const applicationRows = applicationResult.data || []
      const jobRows = jobResult.data || []

      const companyIds = [
        ...new Set(jobRows.map(job => job.company_id).filter(Boolean)),
      ]

      let companyRows = []

      if (companyIds.length > 0) {
        const { data, error: companyError } = await supabase
          .from('companies')
          .select('id, name')
          .in('id', companyIds)

        if (companyError) throw companyError
        companyRows = data || []
      }

      setStudents(studentRows)
      setRecruiters(recruiterRows)
      setApplications(applicationRows)
      setJobs(jobRows)
      setCompanies(companyRows)
    } catch (err) {
      console.error('Reports loading error:', err)
      setError(err.message || 'Unable to load reports.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  const report = useMemo(() => {
    const selected = applications.filter(
      application => application.status === 'selected'
    ).length

    const statusCounts = {
      applied: 0,
      under_review: 0,
      shortlisted: 0,
      selected: 0,
      rejected: 0,
    }

    applications.forEach(application => {
      const status = application.status || 'applied'
      if (Object.hasOwn(statusCounts, status)) {
        statusCounts[status] += 1
      }
    })

    const departmentMap = new Map()

    students.forEach(student => {
      const department = student.department || 'Not specified'

      if (!departmentMap.has(department)) {
        departmentMap.set(department, {
          department,
          students: 0,
          selected: 0,
        })
      }

      departmentMap.get(department).students += 1
    })

    const studentDepartmentMap = new Map(
      students.map(student => [student.id, student.department || 'Not specified'])
    )

    applications
      .filter(application => application.status === 'selected')
      .forEach(application => {
        const department =
          studentDepartmentMap.get(application.student_id) || 'Not specified'

        if (!departmentMap.has(department)) {
          departmentMap.set(department, {
            department,
            students: 0,
            selected: 0,
          })
        }

        departmentMap.get(department).selected += 1
      })

    const departmentStats = [...departmentMap.values()]
      .sort((a, b) => b.selected - a.selected)

    const jobMap = new Map(jobs.map(job => [job.id, job]))
    const companyMap = new Map(companies.map(company => [company.id, company]))
    const companyStatsMap = new Map()

    applications
      .filter(application => application.status === 'selected')
      .forEach(application => {
        const job = jobMap.get(application.job_id)
        const company = job?.company_id
          ? companyMap.get(job.company_id)
          : null

        const name = company?.name || 'Company not specified'

        companyStatsMap.set(
          name,
          (companyStatsMap.get(name) || 0) + 1
        )
      })

    const companyStats = [...companyStatsMap.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)

    return {
      totalStudents: students.length,
      totalRecruiters: recruiters.length,
      totalJobs: jobs.length,
      totalApplications: applications.length,
      selected,
      placementRate: students.length
        ? Math.round((new Set(
            applications
              .filter(application => application.status === 'selected')
              .map(application => application.student_id)
          ).size / students.length) * 100)
        : 0,
      statusCounts,
      departmentStats,
      companyStats,
    }
  }, [students, recruiters, applications, jobs, companies])
  function exportReport() {
    const rows = [
      ['CampusHire Placement Report'],
      ['Generated On', new Date().toLocaleDateString('en-IN')],
      [],
      ['Metric', 'Value'],
      ['Total Students', report.totalStudents],
      ['Total Recruiters', report.totalRecruiters],
      ['Total Jobs', report.totalJobs],
      ['Total Applications', report.totalApplications],
      ['Selected Applications', report.selected],
      ['Placement Rate (%)', report.placementRate],
      [],
      ['Application Status', 'Count'],
      ...Object.entries(report.statusCounts),
      [],
      ['Department', 'Students', 'Selected'],
      ...report.departmentStats.map(item => [
        item.department,
        item.students,
        item.selected,
      ]),
      [],
      ['Company', 'Students Selected'],
      ...report.companyStats.map(item => [item.name, item.count]),
    ]

    const csv = rows
      .map(row =>
        row.map(value =>
          `"${String(value ?? '').replaceAll('"', '""')}"`
        ).join(',')
      )
      .join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'campushire-placement-report.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const jobStatusCounts = {
    published: jobs.filter(job => job.status === 'published').length,
    draft: jobs.filter(job => job.status === 'draft').length,
    closed: jobs.filter(job => job.status === 'closed').length,
  }

  return (
    <AdminLayout>
      <div className="space-y-7">

        {/* Heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Administration / Reports
            </p>

            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Reports & Analytics
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Understand placement performance across your institution.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadReports}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-white dark:hover:bg-slate-800"
            >
              <RefreshCw
                size={16}
                className={loading ? 'animate-spin' : ''}
              />
              Refresh
            </button>

            <button
              onClick={exportReport}
              disabled={loading || Boolean(error)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Download size={16} />
              Export CSV
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-80 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
              <p className="mt-3 text-sm text-slate-500">
                Preparing placement analytics...
              </p>
            </div>
          </div>
        ) : !error && (
          <>
            {/* Main statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                title="Total Students"
                value={report.totalStudents}
                subtitle="Registered student accounts"
                icon={Users}
                color="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
              />

              <StatCard
                title="Total Recruiters"
                value={report.totalRecruiters}
                subtitle="Approved recruiter accounts"
                icon={Building2}
                color="bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400"
              />

              <StatCard
                title="Total Job Postings"
                value={report.totalJobs}
                subtitle="All job posting records"
                icon={BriefcaseBusiness}
                color="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
              />

              <StatCard
                title="Total Applications"
                value={report.totalApplications}
                subtitle="Applications submitted"
                icon={FileText}
                color="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400"
              />

              <StatCard
                title="Selected Students"
                value={report.selected}
                subtitle="Applications marked selected"
                icon={GraduationCap}
                color="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
              />

              <StatCard
                title="Placement Rate"
                value={`${report.placementRate}%`}
                subtitle="Unique selected students / registered students"
                icon={TrendingUp}
                color="bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400"
              />
            </div>

            {/* Application status and job status */}
            <div className="grid gap-6 xl:grid-cols-2">

              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-[#172235]">
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Application Status Distribution
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Breakdown of student applications.
                </p>

                <div className="mt-6 space-y-5">
                  <Bar
                    label="Applied"
                    value={report.statusCounts.applied}
                    total={report.totalApplications}
                    color="bg-blue-600"
                  />

                  <Bar
                    label="Under Review"
                    value={report.statusCounts.under_review}
                    total={report.totalApplications}
                    color="bg-amber-500"
                  />

                  <Bar
                    label="Shortlisted"
                    value={report.statusCounts.shortlisted}
                    total={report.totalApplications}
                    color="bg-violet-600"
                  />

                  <Bar
                    label="Selected"
                    value={report.statusCounts.selected}
                    total={report.totalApplications}
                    color="bg-emerald-600"
                  />

                  <Bar
                    label="Rejected"
                    value={report.statusCounts.rejected}
                    total={report.totalApplications}
                    color="bg-red-500"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-[#172235]">
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Job Posting Overview
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Current status of recruiter job postings.
                </p>

                <div className="mt-6 space-y-5">
                  <Bar
                    label="Published Jobs"
                    value={jobStatusCounts.published}
                    total={report.totalJobs}
                    color="bg-emerald-600"
                  />

                  <Bar
                    label="Draft Jobs"
                    value={jobStatusCounts.draft}
                    total={report.totalJobs}
                    color="bg-amber-500"
                  />

                  <Bar
                    label="Closed Jobs"
                    value={jobStatusCounts.closed}
                    total={report.totalJobs}
                    color="bg-red-500"
                  />
                </div>
              </div>
            </div>

            {/* Department statistics */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-[#172235]">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">
                  Department-wise Placement Statistics
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Registered students and selected applications by department.
                </p>
              </div>

              {report.departmentStats.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No department data available.
                </p>
              ) : (
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full min-w-[500px] text-left">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-700">
                      <tr>
                        <th className="py-3">Department</th>
                        <th className="py-3">Students</th>
                        <th className="py-3">Selected</th>
                        <th className="py-3">Selection ratio</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {report.departmentStats.map(item => (
                        <tr key={item.department}>
                          <td className="py-4 font-medium text-slate-800 dark:text-white">
                            {item.department}
                          </td>

                          <td className="py-4 text-sm text-slate-600 dark:text-slate-300">
                            {item.students}
                          </td>

                          <td className="py-4 text-sm font-semibold text-emerald-600">
                            {item.selected}
                          </td>

                          <td className="py-4 text-sm text-slate-600 dark:text-slate-300">
                            {item.students
                              ? `${Math.round((item.selected / item.students) * 100)}%`
                              : '0%'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Company statistics */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-[#172235]">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Company-wise Hiring Overview
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Companies with selected applications.
              </p>

              {report.companyStats.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No selected applications available yet.
                </p>
              ) : (
                <div className="mt-6 space-y-5">
                  {report.companyStats.map(company => (
                    <Bar
                      key={company.name}
                      label={company.name}
                      value={company.count}
                      total={report.selected}
                      color="bg-blue-600"
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}