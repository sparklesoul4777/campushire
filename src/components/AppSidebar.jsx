import {
  LayoutDashboard,
  BriefcaseBusiness,
  FileText,
  Bookmark,
  UserRound,
  Settings,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Building2,
  Bell,
} from 'lucide-react'

import { NavLink } from 'react-router-dom'
import { useState } from 'react'

const navigation = [
  {
    title: 'WORKSPACE',
    items: [
      { label: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
      { label: 'Browse Jobs', path: '/jobs', icon: BriefcaseBusiness },
      { label: 'My Applications', path: '/student/applications', icon: FileText },
      { label: 'Saved Jobs', path: '/student/saved-jobs', icon: Bookmark },
    ],
  },
  {
    title: 'ACCOUNT',
    items: [
      { label: 'My Profile', path: '/profile', icon: UserRound },
      { label: 'Notifications', path: '/student/notifications', icon: Bell },
      { label: 'Settings', path: '/student/settings', icon: Settings },
    ],
  },
]

export default function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={`relative flex h-screen flex-col border-r border-slate-200 bg-white transition-all duration-300 dark:border-slate-800 dark:bg-[#172235] ${
        collapsed ? 'w-[76px]' : 'w-[250px]'
      }`}
    >
      <div className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-5 dark:border-slate-800">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
          <GraduationCap size={23} />
        </div>

        {!collapsed && (
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              CampusHire
            </h1>
            <p className="text-[10px] font-semibold tracking-[2px] text-slate-400">
              PLACEMENT PORTAL
            </p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-7">
        {navigation.map(section => (
          <div key={section.title}>
            {!collapsed && (
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.5px] text-slate-400">
                {section.title}
              </p>
            )}

            <div className="space-y-1">
              {section.items.map(item => {
                const Icon = item.icon

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/student/dashboard'}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400'
                          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                      }`
                    }
                  >
                    <Icon size={19} className="shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {!collapsed && (
        <div className="m-3 rounded-2xl bg-blue-600 p-4 text-white">
          <Building2 size={22} />
          <p className="mt-3 text-sm font-semibold">Your career starts here</p>
          <p className="mt-1 text-xs leading-5 text-blue-100">
            Explore opportunities and take your next step.
          </p>
        </div>
      )}

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-24 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
      </button>
    </aside>
  )
}