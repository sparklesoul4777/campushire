import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  UserRound,
  Mail,
  Lock,
  ArrowRight,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

export default function RecruiterRegister() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    fullName: '',
    companyName: '',
    email: '',
    password: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    setError('')
    setMessage('')

    if (form.password.length < 6) {
      setError('Password must contain at least 6 characters.')
      return
    }

    if (!form.companyName.trim()) {
      setError('Please enter your company name.')
      return
    }

    setLoading(true)

    try {
      const { data, error: signupError } =
        await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            data: {
              full_name: form.fullName.trim(),
              company_name: form.companyName.trim(),
              account_type: 'recruiter_request',
            },
          },
        })

      if (signupError) throw signupError

      if (!data.user) {
        throw new Error('Account creation failed. Please try again.')
      }

      // The database trigger creates the recruiter request.
      // No recruiter role is assigned during registration.

      setMessage(
        data.session
          ? 'Registration successful! Your recruiter account is awaiting admin approval.'
          : 'Account created! Please verify your email. Your recruiter request has been submitted.'
      )

      if (data.session) {
        setTimeout(() => navigate('/login'), 2000)
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101828] dark:text-white'

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7FC] px-4 py-10 dark:bg-[#101828]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/40 dark:border-slate-700 dark:bg-[#172235] sm:p-10">

        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white">
            <Building2 size={27} />
          </div>

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Recruiter Registration
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Register your company and connect with talented students.
          </p>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Recruiter Name */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Recruiter Name
            </label>

            <div className="relative">
              <UserRound
                className="absolute left-3.5 top-3.5 text-slate-400"
                size={18}
              />

              <input
                required
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                placeholder="Your full name"
                className={inputClass}
              />
            </div>
          </div>

          {/* Company Name */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Company Name
            </label>

            <div className="relative">
              <Building2
                className="absolute left-3.5 top-3.5 text-slate-400"
                size={18}
              />

              <input
                required
                name="companyName"
                value={form.companyName}
                onChange={handleChange}
                placeholder="Your company name"
                className={inputClass}
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Work Email
            </label>

            <div className="relative">
              <Mail
                className="absolute left-3.5 top-3.5 text-slate-400"
                size={18}
              />

              <input
                required
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@company.com"
                className={inputClass}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Password
            </label>

            <div className="relative">
              <Lock
                className="absolute left-3.5 top-3.5 text-slate-400"
                size={18}
              />

              <input
                required
                type="password"
                minLength={6}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Create a password"
                className={inputClass}
              />
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Success */}
          {message && (
            <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
              {message}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Create Recruiter Account'}

            {!loading && <ArrowRight size={17} />}
          </button>
        </form>

        {/* Login Link */}
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Already registered?{' '}
          <Link
            to="/login"
            className="font-semibold text-blue-600 hover:text-blue-700"
          >
            Sign in
          </Link>
        </p>

        {/* Approval Notice */}
        <p className="mt-5 text-center text-xs text-slate-400">
          Recruiter accounts require administrator approval before accessing recruiter features.
        </p>
      </div>
    </div>
  )
}