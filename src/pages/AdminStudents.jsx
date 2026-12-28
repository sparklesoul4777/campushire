import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Users,
  RefreshCw,
  Eye,
  X,
  GraduationCap,
  Mail,
  Phone,
  Building2,
  Award,
  AlertCircle,
} from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import { supabase } from '../lib/supabaseClient'

export default function AdminStudents() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('all')
  const [selectedStudent, setSelectedStudent] = useState(null)

  async function loadStudents() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, phone, department, cgpa, skills, created_at')
      .eq('role', 'student')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Student loading error:', error)
      setError(error.message)
      setStudents([])
    } else {
      setStudents(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadStudents()
  }, [])

  const departments = useMemo(() => {
    return [...new Set(
      students
        .map(student => student.department)
        .filter(Boolean)
    )].sort()
  }, [students])

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const query = search.toLowerCase().trim()

      const matchesSearch =
        !query ||
        student.full_name?.toLowerCase().includes(query) ||
        student.email?.toLowerCase().includes(query)

      const matchesDepartment =
        department === 'all' || student.department === department

      return matchesSearch && matchesDepartment
    })
  }, [students, search, department])

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-600">
              Administration / Students
            </p>

            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              Student Management
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              View and manage student information across your institution.
            </p>
          </div>

          <button
            onClick={loadStudents}
            disabled={loading}
            className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#172235] dark:text-slate-200"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Student count */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#172235]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Students
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {loading ? '—' : students.length.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <Users size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#172235]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Departments Represented
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {loading ? '—' : departments.length}
                </p>
              </div>
              <div className="rounded-xl bg-violet-50 p-3 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400">
                <Building2 size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Search and filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row dark:border-slate-800 dark:bg-[#172235]">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by student name or email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101828] dark:text-white"
            />
          </div>

          <select
            value={department}
            onChange={e => setDepartment(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101828] dark:text-white"
          >
            <option value="all">All Departments</option>
            {departments.map(item => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>

        {/* Error */}
        {error && (
          <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={19} />
            <div>
              <p className="font-bold">Unable to load students</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Students table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#172235]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                Student Database
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {loading ? 'Loading records...' : `${filteredStudents.length} students found`}
              </p>
            </div>
            <GraduationCap className="text-blue-600" size={23} />
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Loading student records...
            </div>
          ) : error ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Student records could not be displayed.
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <Users size={36} className="mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700 dark:text-slate-200">
                No students found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try changing your search or department filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-[#101828]">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Student</th>
                    <th className="px-5 py-4 font-semibold">Department</th>
                    <th className="px-5 py-4 font-semibold">CGPA</th>
                    <th className="px-5 py-4 font-semibold">Phone</th>
                    <th className="px-5 py-4 font-semibold">Skills</th>
                    <th className="px-5 py-4 text-right font-semibold">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStudents.map(student => (
                    <tr
                      key={student.id}
                      className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 dark:bg-blue-900 dark:text-blue-200">
                            {(student.full_name || 'S').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {student.full_name || 'Unnamed Student'}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {student.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {student.department || 'Not added'}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                          {student.cgpa ?? '—'}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {student.phone || '—'}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {student.skills?.length || 0} skills
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedStudent(student)}
                          className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400"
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

        {/* Student detail modal */}
        {selectedStudent && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedStudent(null)}
          >
            <div
              className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#172235]"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Student Profile
                  </p>
                  <h2 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
                    {selectedStudent.full_name || 'Unnamed Student'}
                  </h2>
                </div>

                <button
                  onClick={() => setSelectedStudent(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close student details"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mt-6 space-y-4">
                <DetailRow icon={Mail} label="Email" value={selectedStudent.email} />
                <DetailRow icon={Phone} label="Phone" value={selectedStudent.phone} />
                <DetailRow icon={Building2} label="Department" value={selectedStudent.department} />
                <DetailRow icon={Award} label="CGPA" value={selectedStudent.cgpa} />
              </div>

              <div className="mt-6">
                <p className="mb-3 text-sm font-bold text-slate-800 dark:text-white">
                  Technical Skills
                </p>

                <div className="flex flex-wrap gap-2">
                  {selectedStudent.skills?.length ? (
                    selectedStudent.skills.map(skill => (
                      <span
                        key={skill}
                        className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">
                      No skills added yet.
                    </p>
                  )}
                </div>
              </div>

              <button
                onClick={() => setSelectedStudent(null)}
                className="mt-8 w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700"
              >
                Close Profile
              </button>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  )
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-[#101828]">
      <div className="rounded-lg bg-white p-2 text-blue-600 dark:bg-slate-800">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="break-words text-sm font-semibold text-slate-800 dark:text-white">
          {value ?? 'Not provided'}
        </p>
      </div>
    </div>
  )
}