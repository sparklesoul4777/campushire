import { useEffect, useState } from 'react'
import {
  Building2,
  Globe,
  MapPin,
  FileText,
  Save,
  RefreshCw,
  CheckCircle,
} from 'lucide-react'

import RecruiterLayout from '../components/RecruiterLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'

export default function RecruiterCompany() {
  const { user } = useAuth()

  const [companyId, setCompanyId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    name: '',
    website: '',
    description: '',
    location: '',
  })

  const loadCompany = async () => {
    if (!user) return

    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('recruiter_id', user.id)
      .maybeSingle()

    if (error) {
      setError(error.message)
    } else if (data) {
      setCompanyId(data.id)
      setForm({
        name: data.name || '',
        website: data.website || '',
        description: data.description || '',
        location: data.location || '',
      })
    }

    setLoading(false)
  }

  useEffect(() => {
    loadCompany()
  }, [user])

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const saveCompany = async (e) => {
    e.preventDefault()

    if (!user) return

    if (!form.name.trim()) {
      setError('Please enter your company name.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    const companyData = {
      recruiter_id: user.id,
      name: form.name.trim(),
      website: form.website.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
    }

    let result

    if (companyId) {
      result = await supabase
        .from('companies')
        .update(companyData)
        .eq('id', companyId)
        .eq('recruiter_id', user.id)
    } else {
      result = await supabase
        .from('companies')
        .insert([companyData])
        .select()
        .single()
    }

    if (result.error) {
      setError(result.error.message)
    } else {
      if (result.data?.id) {
        setCompanyId(result.data.id)
      }

      setSuccess('Company profile saved successfully!')
    }

    setSaving(false)
  }
  return (
    <RecruiterLayout>
      <div className="space-y-6">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Company Profile
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your company information and public identity.
          </p>
        </div>

        {/* Company Banner */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-7 text-white">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center">
              <Building2 size={34} />
            </div>

            <div>
              <p className="text-sm text-blue-100">Company Workspace</p>
              <h2 className="text-2xl font-bold mt-1">
                {form.name || 'Your Company'}
              </h2>
              <p className="text-sm text-blue-100 mt-1">
                {form.location || 'Add your company location'}
              </p>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 text-red-700 border border-red-200">
            {error}
          </div>
        )}

        {success && (
          <div className="p-4 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-2">
            <CheckCircle size={18} />
            {success}
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-slate-500">
            Loading company profile...
          </div>
        ) : (
          <form onSubmit={saveCompany} className="space-y-6">

            {/* Basic Information */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                  Basic Information
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Enter your official company details.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Company Name *
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter company name"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Company Website
                </label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    type="url"
                    name="website"
                    value={form.website}
                    onChange={handleChange}
                    placeholder="https://www.example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Company Location
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="City, State, Country"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Company Description
                </label>
                <div className="relative">
                  <FileText className="absolute left-3 top-4 text-slate-400" size={18} />
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows={6}
                    placeholder="Tell students about your company, culture, work and opportunities..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                  />
                </div>
              </div>
            </div>

            {/* Save */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
              <button
                type="button"
                onClick={loadCompany}
                disabled={loading || saving}
                className="flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RefreshCw size={17} />
                Reload
              </button>

              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
              >
                <Save size={18} />
                {saving ? 'Saving...' : 'Save Company Profile'}
              </button>
            </div>
          </form>
        )}
      </div>
    </RecruiterLayout>
  )
}