import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Users,
  ChartNoAxesCombined,
  Building2,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Sun,
  Moon,
  ChevronRight,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const navigation = [
  {
    label: 'Dashboard',
    path: '/recruiter/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'My Jobs',
    path: '/recruiter/jobs',
    icon: BriefcaseBusiness,
  },
  {
    label: 'Applicants',
    path: '/recruiter/applicants',
    icon: Users,
  },
  {
    label: 'Analytics',
    path: '/recruiter/analytics',
    icon: ChartNoAxesCombined,
  },
  {
    label: 'Company Profile',
    path: '/recruiter/company',
    icon: Building2,
  },
  {
    label: 'Settings',
    path: '/recruiter/settings',
    icon: Settings,
  },
]

export default function RecruiterLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const { user, profile, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      alert(error.message)
    }
  }

  const fullName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    'Recruiter'

  const initials = fullName
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="min-h-screen bg-[#F5F7FC] dark:bg-[#101828]">

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-slate-200 bg-white transition-transform duration-300 dark:border-slate-700 dark:bg-[#172235] ${
          sidebarOpen
            ? 'translate-x-0'
            : '-translate-x-full md:translate-x-0'
        }`}
      >

        {/* Brand */}
        <div className="flex h-[76px] items-center justify-between border-b border-slate-200 px-6 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <BriefcaseBusiness size={21} />
            </div>

            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                CampusHire
              </h1>
              <p className="text-[11px] font-medium text-slate-500">
                Recruiter Workspace
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Recruitment
          </p>

          <nav className="space-y-1">
            {navigation.map(item => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon size={19} />
                  <span className="flex-1">{item.label}</span>
                  <ChevronRight size={15} className="opacity-50" />
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* Recruiter Account */}
        <div className="border-t border-slate-200 p-4 dark:border-slate-700">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-[#101828]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {fullName}
              </p>
              <p className="text-xs text-slate-500">
                Recruiter
              </p>
            </div>

            <button
              onClick={handleLogout}
              title="Logout"
              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="min-h-screen md:pl-[260px]">

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-xl sm:px-8 dark:border-slate-700 dark:bg-[#172235]/90">

          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Recruiter Portal
              </p>
              <p className="hidden text-xs text-slate-500 sm:block">
                Manage your recruitment activities
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/recruiter/settings')}
              className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Notifications"
            >
              <Bell size={19} />
            </button>

            <button
              onClick={toggleTheme}
              className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Toggle theme"
            >
              {theme === 'light' ? (
                <Moon size={19} />
              ) : (
                <Sun size={19} />
              )}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-5 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}