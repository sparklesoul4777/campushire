import { useState } from 'react'
import {
  Bell,
  Search,
  Sun,
  Moon,
  LogOut,
  UserRound,
} from 'lucide-react'

import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function AppHeader() {
  const { theme, toggleTheme } = useTheme()
  const { user, profile, logout } = useAuth()
  const navigate = useNavigate()

  const [loggingOut, setLoggingOut] = useState(false)

  const fullName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    'Student'

  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(name => name[0])
    .join('')
    .toUpperCase()

  const handleLogout = async () => {
    if (loggingOut) return

    setLoggingOut(true)

    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      console.error('Logout failed:', error.message)
      alert('Unable to sign out. Please try again.')
    } finally {
      setLoggingOut(false)
    }
  }

  const handleNotifications = () => {
    navigate('/student/notifications')
  }

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8 dark:border-slate-800 dark:bg-[#172235]">

      {/* Page information */}
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Student Workspace
        </h2>

        <p className="hidden text-xs text-slate-400 sm:block">
          Manage your placement journey
        </p>
      </div>

      {/* Header actions */}
      <div className="flex items-center gap-3">

        {/* Search */}
        <div className="hidden h-10 items-center gap-2 rounded-xl bg-slate-50 px-3 md:flex dark:bg-slate-800">
          <Search
            size={17}
            className="text-slate-400"
          />

          <input
            type="search"
            placeholder="Search anything..."
            aria-label="Search"
            className="w-36 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-white"
          />
        </div>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle theme"
          title="Toggle theme"
        >
          {theme === 'light' ? (
            <Moon size={18} />
          ) : (
            <Sun size={18} />
          )}
        </button>

        {/* Notifications */}
        <button
          type="button"
          onClick={handleNotifications}
          className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="View notifications"
          title="Notifications"
        >
          <Bell size={18} />

          {/* Notification indicator */}
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {/* Student profile */}
        <div
          className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
          title={fullName}
        >
          {initials || <UserRound size={18} />}
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-red-500/10"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={18} />
        </button>

      </div>
    </header>
  )
}