import { useEffect, useState } from 'react'
import {
  FileText,
  Upload,
  Download,
  Eye,
  Trash2,
  Star,
  RefreshCw,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

const BUCKET = 'student-resumes'
const MAX_FILE_SIZE = 5 * 1024 * 1024

export default function ResumeLibrary() {
  const { user } = useAuth()

  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (user?.id) loadResumes()
  }, [user?.id])

  const loadResumes = async () => {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('student_resumes')
      .select('*')
      .eq('student_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setResumes(data || [])
    }

    setLoading(false)
  }

  const validateFile = file => {
    if (!file) return 'Please select a PDF file.'

    if (
      file.type !== 'application/pdf' ||
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      return 'Only PDF files are allowed.'
    }

    if (file.size > MAX_FILE_SIZE) {
      return 'File size must be 5 MB or less.'
    }

    return ''
  }

  const uploadResume = async (file, title) => {
    const fileError = validateFile(file)

    if (fileError) {
      setError(fileError)
      return null
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const filePath = `${user.id}/${crypto.randomUUID()}-${safeName}`

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, file, {
        contentType: 'application/pdf',
        upsert: false,
      })

    if (uploadError) {
      setError(uploadError.message)
      return null
    }

    return {
      title,
      file_name: file.name,
      file_path: filePath,
    }
  }

  const handleUpload = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    const defaultTitle = file.name.replace(/\.pdf$/i, '')
    const title = window.prompt('Give this resume a title:', defaultTitle)

    if (title === null) return

    if (!title.trim()) {
      setError('Resume title cannot be empty.')
      return
    }

    setUploading(true)
    setError('')
    setMessage('')

    try {
      const uploaded = await uploadResume(file, title.trim())
      if (!uploaded) return

      const { data: existing } = await supabase
        .from('student_resumes')
        .select('id')
        .eq('student_id', user.id)
        .limit(1)

      const { error: insertError } = await supabase
        .from('student_resumes')
        .insert({
          ...uploaded,
          student_id: user.id,
          is_default: !existing?.length,
        })

      if (insertError) {
        await supabase.storage.from(BUCKET).remove([uploaded.file_path])
        setError(insertError.message)
        return
      }

      setMessage('Resume uploaded successfully.')
      await loadResumes()
    } catch (err) {
      setError(err.message || 'Unable to upload resume.')
    } finally {
      setUploading(false)
    }
  }
  const handleReplace = async (resume, event) => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    setBusyId(resume.id)
    setError('')
    setMessage('')

    try {
      const uploaded = await uploadResume(file, resume.title)
      if (!uploaded) return

      const { error: updateError } = await supabase
        .from('student_resumes')
        .update({
          file_name: uploaded.file_name,
          file_path: uploaded.file_path,
          updated_at: new Date().toISOString(),
        })
        .eq('id', resume.id)
        .eq('student_id', user.id)

      if (updateError) {
        await supabase.storage.from(BUCKET).remove([uploaded.file_path])
        setError(updateError.message)
        return
      }

      const { error: removeError } = await supabase.storage
        .from(BUCKET)
        .remove([resume.file_path])

      if (removeError) {
        setError('Resume replaced, but the previous file could not be removed.')
      } else {
        setMessage('Resume replaced successfully.')
      }

      await loadResumes()
    } catch (err) {
      setError(err.message || 'Unable to replace resume.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDefault = async resume => {
    setBusyId(resume.id)
    setError('')
    setMessage('')

    try {
      const { error: clearError } = await supabase
        .from('student_resumes')
        .update({ is_default: false })
        .eq('student_id', user.id)

      if (clearError) throw clearError

      const { error: setError } = await supabase
        .from('student_resumes')
        .update({ is_default: true })
        .eq('id', resume.id)
        .eq('student_id', user.id)

      if (setError) throw setError

      setMessage('Default resume updated.')
      await loadResumes()
    } catch (err) {
      setError(err.message || 'Unable to update default resume.')
      await loadResumes()
    } finally {
      setBusyId(null)
    }
  }

  const openResume = async resume => {
    setBusyId(resume.id)
    setError('')

    try {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(resume.file_path, 60)

      if (error) throw error

      window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setError(err.message || 'Unable to open resume.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async resume => {
    const confirmed = window.confirm(
      `Delete "${resume.title}" permanently?`
    )

    if (!confirmed) return

    setBusyId(resume.id)
    setError('')
    setMessage('')

    try {
      const { error: deleteError } = await supabase
        .from('student_resumes')
        .delete()
        .eq('id', resume.id)
        .eq('student_id', user.id)

      if (deleteError) throw deleteError

      const { error: storageError } = await supabase.storage
        .from(BUCKET)
        .remove([resume.file_path])

      if (storageError) {
        setError('Resume record deleted, but its storage file could not be removed.')
      } else {
        setMessage('Resume deleted successfully.')
      }

      await loadResumes()
    } catch (err) {
      setError(err.message || 'Unable to delete resume.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#172235]">

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10">
            <FileText size={21} />
          </div>

          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">
              Resume Library
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage resumes for different job roles
            </p>
          </div>
        </div>

        <label className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
          {uploading ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Upload size={17} />
          )}

          {uploading ? 'Uploading...' : 'Upload Resume'}

          <input
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            disabled={uploading}
            onChange={handleUpload}
          />
        </label>
      </div>

      <div className="mt-5 rounded-xl bg-blue-50 p-4 text-xs leading-5 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
        Upload PDF files up to 5 MB. Keep separate resumes for different job roles and choose the most relevant one when applying.
      </div>

      {error && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {message && (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 size={17} />
          {message}
        </div>
      )}

      <div className="mt-6 space-y-3">

        {loading ? (
          <div className="flex justify-center py-10">
            <LoaderCircle className="animate-spin text-blue-600" size={28} />
          </div>
        ) : resumes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
            <FileText size={34} className="mx-auto text-slate-400" />

            <p className="mt-3 font-semibold text-slate-700 dark:text-slate-200">
              No resumes uploaded yet
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Upload your first resume to get started.
            </p>
          </div>
        ) : (
          resumes.map(resume => (
            <article
              key={resume.id}
              className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="rounded-xl bg-red-50 p-3 text-red-500 dark:bg-red-500/10">
                    <FileText size={22} />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-bold text-slate-800 dark:text-white">
                        {resume.title}
                      </h3>

                      {resume.is_default && (
                        <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                          DEFAULT
                        </span>
                      )}
                    </div>

                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                      {resume.file_name}
                    </p>

                    <p className="mt-1 text-[11px] text-slate-400">
                      Added {new Date(resume.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">

                  <button
                    type="button"
                    onClick={() => openResume(resume)}
                    disabled={busyId === resume.id}
                    title="Preview resume"
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Eye size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={() => openResume(resume)}
                    disabled={busyId === resume.id}
                    title="Download or open resume"
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Download size={16} />
                  </button>

                  {!resume.is_default && (
                    <button
                      type="button"
                      onClick={() => handleDefault(resume)}
                      disabled={busyId === resume.id}
                      title="Set as default"
                      className="rounded-lg border border-slate-200 p-2 text-amber-600 hover:bg-amber-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-amber-500/10"
                    >
                      <Star size={16} />
                    </button>
                  )}

                  <label
                    title="Replace resume file"
                    className="cursor-pointer rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-blue-500/10"
                  >
                    <RefreshCw size={16} />
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="hidden"
                      disabled={busyId === resume.id}
                      onChange={event => handleReplace(resume, event)}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => handleDelete(resume)}
                    disabled={busyId === resume.id}
                    title="Delete resume"
                    className="rounded-lg border border-slate-200 p-2 text-red-500 hover:bg-red-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-red-500/10"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {busyId === resume.id && (
                <p className="mt-3 flex items-center gap-2 text-xs text-blue-600">
                  <LoaderCircle size={14} className="animate-spin" />
                  Processing...
                </p>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  )
}