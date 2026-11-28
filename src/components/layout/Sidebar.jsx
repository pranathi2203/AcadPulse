
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  UserCircle,
  CalendarCheck,
  FileSpreadsheet,
  Award,
  TrendingUp,
  Settings,
  GraduationCap,
  X,
  Database,
} from 'lucide-react'

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'My Profile', to: '/profile', icon: UserCircle },
  { label: 'Attendance', to: '/attendance', icon: CalendarCheck },
  { label: 'Marks', to: '/marks', icon: FileSpreadsheet },
  { label: 'CGPA', to: '/cgpa', icon: Award },
  { label: 'Performance Analytics', to: '/analytics', icon: TrendingUp },
  { label: 'Settings', to: '/settings', icon: Settings },
]

export function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800/80 bg-[#0a0f1d]/95 backdrop-blur-xl transition-transform duration-300 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <NavLink to="/" onClick={onClose} className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 shadow-lg shadow-purple-500/25">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-display block text-base font-bold tracking-tight text-white">
                AcadPulse
              </span>
              <span className="block text-[11px] font-medium text-slate-400">
                Academic Tracker
              </span>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Academic Menu
          </p>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-600/25 via-indigo-600/20 to-blue-600/15 text-white shadow-sm ring-1 ring-purple-500/35'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                        isActive
                          ? 'text-purple-400'
                          : 'text-slate-500 group-hover:text-blue-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                    {isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gradient-to-r from-purple-400 to-blue-400" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="rounded-xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 to-blue-500/10 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-purple-300">
              <Database className="h-3.5 w-3.5" />
              <span>Sample Data Mode</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              Viewing 4 sample student profiles. Database & auth will connect in Phase 2.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
