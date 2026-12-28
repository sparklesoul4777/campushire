import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  GraduationCap,
  Eye,
  EyeOff,
  UserRound,
  Mail,
  LockKeyhole,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

export default function Register() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (form.fullName.trim().length < 2) {
      setError('Please enter your full name.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.')
      return
    }

    if (form.password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            full_name: form.fullName.trim(),
          },
        },
      })

      if (error) throw error

      if (!data.user) {
        throw new Error('Registration could not be completed. Please try again.')
      }

      setSuccess(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">

      {/* Left branding panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[#172B5B] p-12 text-white lg:flex">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-40 -left-32 h-[450px] w-[450px] rounded-full border border-white/10" />

        <Link to="/" className="relative flex items-center gap-3">
          <div className="rounded-xl bg-blue-500 p-2.5">
            <GraduationCap size={26} />
          </div>
          <span className="text-xl font-extrabold">CampusHire</span>
        </Link>

        <div className="relative max-w-lg">
          <span className="rounded-full border border-blue-300/30 bg-blue-400/10 px-4 py-2 text-xs font-semibold tracking-wider text-blue-200">
            YOUR CAREER STARTS HERE
          </span>

          <h1 className="mt-8 text-5xl font-extrabold leading-tight">
            Turn your
            <span className="block text-blue-300">
              potential
            </span>
            into opportunity.
          </h1>

          <p className="mt-6 text-base leading-8 text-blue-100/75">
            Discover opportunities, connect with recruiters and
            take control of your placement journey with CampusHire.
          </p>

          <div className="mt-10 space-y-5">
            {[
              'Discover career opportunities',
              'Track your applications',
              'Connect with top recruiters',
            ].map(item => (
              <div key={item} className="flex items-center gap-3">
                <CheckCircle2 size={19} className="text-blue-300" />
                <span className="text-sm text-blue-100">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-blue-200/60">
          © 2026 CampusHire. All rights reserved.
        </p>
      </section>

      {/* Registration form */}
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">

          <Link to="/" className="mb-10 flex items-center gap-2 lg:hidden">
            <GraduationCap className="text-blue-600" size={30} />
            <span className="text-xl font-extrabold text-slate-900">
              CampusHire
            </span>
          </Link>

          {success ? (
            <div className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={34} />
              </div>

              <h1 className="mt-6 text-2xl font-bold text-slate-900">
                Registration successful!
              </h1>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                If email confirmation is enabled, check your inbox
                and verify your email before logging in.
              </p>

              <Link
                to="/login"
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Continue to Login <ArrowRight size={17} />
              </Link>
            </div>
          ) : (
            <>
              <div>
                <p className="text-sm font-semibold text-blue-600">
                  GET STARTED FOR FREE
                </p>

                <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                  Create your account
                </h1>

                <p className="mt-3 text-sm text-slate-500">
                  Join CampusHire and start your placement journey.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">

                {/* Full name */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full name
                  </label>

                  <div className="relative">
                    <UserRound className="absolute left-4 top-3.5 text-slate-400" size={18} />
                    <input
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                      className={inputClass}
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email address
                  </label>

                  <div className="relative">
                    <Mail className="absolute left-4 top-3.5 text-slate-400" size={18} />
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      className={inputClass}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Password
                  </label>

                  <div className="relative">
                    <LockKeyhole className="absolute left-4 top-3.5 text-slate-400" size={18} />

                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Minimum 8 characters"
                      className={inputClass}
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-3.5 text-slate-400"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Confirm password */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Confirm password
                  </label>

                  <div className="relative">
                    <LockKeyhole className="absolute left-4 top-3.5 text-slate-400" size={18} />

                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter your password"
                      className={inputClass}
                      autoComplete="new-password"
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-3.5 text-slate-400"
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Creating account...' : 'Create Account'}
                  {!loading && <ArrowRight size={18} />}
                </button>
              </form>

              <p className="mt-7 text-center text-sm text-slate-500">
                Already have an account?{' '}
                <Link to="/login" className="font-bold text-blue-600 hover:text-blue-700">
                  Sign in
                </Link>
              </p>

              <p className="mt-8 text-center text-xs text-slate-400">
                By creating an account, you agree to our Terms of Service and Privacy Policy.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  )
}