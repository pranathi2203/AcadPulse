
import { Menu, Sparkles, ChevronDown, LogOut } from 'lucide-react'
import { useStudent } from '../../context/StudentContext'
import { useAuth } from '../../context/AuthContext'

export function Header({ onOpenSidebar }) {
  const { students, activeStudent, activeStudentId, setActiveStudentId } = useStudent()
  const { signOut } = useAuth()

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Sign out failed:', error)
      alert(error.message || 'Could not sign out. Please try again.')
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070b14]/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-300 transition hover:border-purple-500/40 hover:text-white lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden items-center gap-2 rounded-full border border-blue-500/25 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300 sm:inline-flex">
          <Sparkles className="h-3.5 w-3.5 text-purple-400" />
          <span>
            {activeStudent
              ? `Semester ${activeStudent.currentSemester ?? '—'} • ${activeStudent.batch ?? ''}`
              : 'No student selected'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex items-center">
          <label htmlFor="student-switcher" className="sr-only">
            Switch Student
          </label>

          <div
            className={`mr-2.5 hidden h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ${activeStudent?.avatarGradient || 'from-purple-500 to-blue-500'} text-xs font-bold text-white shadow-md sm:flex`}
          >
            {activeStudent?.initials || 'S'}
          </div>

          <div className="relative">
            <select
              id="student-switcher"
              value={activeStudentId ?? ''}
              disabled={!students.length}
              onChange={(e) => setActiveStudentId(e.target.value)}
              className="appearance-none rounded-xl border border-slate-700/80 bg-[#0f172a] py-2 pr-9 pl-3.5 text-xs font-medium text-slate-100 shadow-sm transition hover:border-purple-500/50 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              {!students.length && (
                <option value="">No students added</option>
              )}

              {students.map((student) => (
                <option
                  key={student.id}
                  value={student.id}
                  className="bg-[#0f172a] text-slate-100"
                >
                  {student.fullName || student.name || 'Student'} ({student.rollNumber || 'No roll number'})
                </option>
              ))}
            </select>

            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 transition hover:border-red-500/60 hover:bg-red-500/20 hover:text-red-200"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  )
}
