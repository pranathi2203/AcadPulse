import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  CalendarCheck,
  TrendingUp,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Sparkles,
  FlaskConical,
  Info,
} from 'lucide-react'
import { useStudent } from '../context/StudentContext'
import {
  computeAcademicSummary,
  calculateAverageAttendance,
  getAttendanceStatus,
  getSubjectTotals,
  getInitials,
} from '../utils/academicCalculations'
import { StatCard } from '../components/ui/StatCard'
import { Badge } from '../components/ui/Badge'
import { PerformanceChart } from '../components/charts/PerformanceChart'
import { AttendanceOverviewChart } from '../components/charts/AttendanceOverviewChart'

export function DashboardPage() {
  const { activeStudent, settings, isDemoMode, enterDemoMode, exitDemoMode } = useStudent()

  // ── Empty / no-student state ──────────────────────────────────────────────
  if (!activeStudent) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
        <div className="rounded-2xl border border-slate-800 bg-[#0d1424]/90 p-10 shadow-xl">
          <BookOpen className="mx-auto mb-4 h-12 w-12 text-purple-400" />
          <h2 className="font-display text-xl font-bold text-white">No Students Yet</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-400">
            Add your first student profile from the{' '}
            <Link to="/profile" className="text-purple-300 hover:underline">
              Profile page
            </Link>
            , or preview sample data in Demo Mode.
          </p>
          <button
            type="button"
            onClick={enterDemoMode}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-110"
          >
            <FlaskConical className="h-4 w-4" /> Preview Demo Mode
          </button>
        </div>
      </div>
    )
  }

  // ── Derived values from new data shape ───────────────────────────────────
  const summary = computeAcademicSummary(activeStudent, settings?.gradingRules)
  const { cgpa, currentSgpa, semesters, totalCredits } = summary

  const currentSemSubjects = (activeStudent.subjects || []).filter(
    (s) => Number(s.semester) === Number(activeStudent.currentSemester),
  )
  const allSubjects = activeStudent.subjects || []
  const totalSubjects = currentSemSubjects.length

  const avgAttendance = calculateAverageAttendance(currentSemSubjects)
  const attendanceStatus = getAttendanceStatus(avgAttendance, settings.attendanceThreshold)
  const lowAttendanceSubjects = currentSemSubjects.filter(
    (s) => getSubjectTotals(s).attendancePercentage < settings.attendanceThreshold,
  )

  // Readable name, initials, notes & updates
  const displayName = activeStudent.fullName || activeStudent.name || 'Student'
  const firstName = displayName.split(' ')[0]
  const initials = getInitials(displayName)
  const notes = (activeStudent.notes || []).slice(0, 4)

  // Current semester term label
  const currentSemRecord = semesters.find(
    (s) => s.semester === Number(activeStudent.currentSemester),
  )
  const semTerm = currentSemRecord?.term || `Semester ${activeStudent.currentSemester}`

  const getUpdateIcon = (type) => {
    switch (type) {
      case 'marks':
        return <FileSpreadsheet className="h-4 w-4 text-purple-400" />
      case 'attendance':
        return <CalendarCheck className="h-4 w-4 text-blue-400" />
      case 'grade':
        return <Award className="h-4 w-4 text-emerald-400" />
      default:
        return <Sparkles className="h-4 w-4 text-indigo-400" />
    }
  }

  return (
    <div className="space-y-6">
      {/* ── Demo Mode Banner ─────────────────────────────────────────────── */}
      {isDemoMode && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-amber-200">
            <FlaskConical className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              <strong>Demo Mode Active</strong> — Showing preview data only. Not saved anywhere.
            </span>
          </div>
          <button
            type="button"
            onClick={exitDemoMode}
            className="shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
          >
            Exit Demo
          </button>
        </div>
      )}

      {/* ── Welcome & Profile Summary Banner ─────────────────────────────── */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#10182b] via-[#0d1424] to-[#0b1020] p-6 shadow-xl">
        <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-blue-600/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="purple">
                Semester {activeStudent.currentSemester} Active
              </Badge>
              <Badge variant="blue">{activeStudent.rollNumber}</Badge>
              <Badge variant="default">{totalCredits} Credits</Badge>
              {isDemoMode && (
                <Badge variant="amber">⚗ DEMO DATA</Badge>
              )}
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome back, {firstName}!
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              Academic snapshot for <span className="font-semibold text-white">{semTerm}</span>.
              Track GPA progression, subject attendance, and evaluations in one place.
            </p>
          </div>

          {/* Profile Summary Card */}
          <div className="flex items-center gap-4 rounded-2xl border border-slate-700/60 bg-slate-900/70 p-4 backdrop-blur-md lg:min-w-[280px]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 font-display text-base font-bold text-white shadow-lg">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{displayName}</p>
              <p className="truncate text-xs text-slate-400">
                {activeStudent.branch || activeStudent.program || 'No branch set'}
              </p>
              <p className="mt-0.5 text-[11px] text-purple-300">
                {activeStudent.section || ''}{activeStudent.academicYear ? ` • ${activeStudent.academicYear}` : ''}
              </p>
            </div>
            <Link
              to="/profile"
              className="rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-slate-300 transition hover:border-purple-500/50 hover:text-white"
              title="View full profile"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── KPI Cards ────────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Cumulative CGPA"
          value={cgpa.toFixed(2)}
          subtitle={`Out of 10.0 • ${semesters.length} semester(s)`}
          trend={cgpa >= settings.targetCgpa ? 'On Target' : `Goal ${settings.targetCgpa}`}
          icon={Award}
          accent="purple"
          compact={settings.compactCards}
        />
        <StatCard
          title={`Sem ${activeStudent.currentSemester} SGPA`}
          value={currentSgpa.toFixed(2)}
          subtitle={semTerm}
          trend={summary.currentSgpaSource === 'manual' ? 'Manual' : 'Computed'}
          icon={TrendingUp}
          accent="blue"
          compact={settings.compactCards}
        />
        <StatCard
          title="Avg Attendance"
          value={`${avgAttendance}%`}
          subtitle={`Min required: ${settings.attendanceThreshold}%`}
          trend={attendanceStatus.label}
          icon={CalendarCheck}
          accent={avgAttendance >= settings.attendanceThreshold ? 'emerald' : 'purple'}
          compact={settings.compactCards}
        />
        <StatCard
          title="Subjects This Sem"
          value={totalSubjects}
          subtitle={`${currentSemSubjects.reduce((a, s) => a + (Number(s.credits) || 0), 0)} credits this semester`}
          trend={activeStudent.section || `Sem ${activeStudent.currentSemester}`}
          icon={BookOpen}
          accent="indigo"
          compact={settings.compactCards}
        />
      </section>

      {/* ── Charts ───────────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Performance Graph */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Academic Performance Trend
              </h2>
              <p className="text-xs text-slate-400">Semester-wise SGPA progression</p>
            </div>
            <Link
              to="/cgpa"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-purple-300 transition hover:border-purple-500/40 hover:text-white"
            >
              CGPA Details <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {semesters.length > 0 ? (
            <PerformanceChart semesters={semesters} height={290} />
          ) : (
            <div className="flex h-[290px] items-center justify-center text-sm text-slate-500">
              Add semester records to see your SGPA trend here.
            </div>
          )}
        </div>

        {/* Attendance Overview */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg lg:col-span-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Attendance Overview
              </h2>
              <p className="text-xs text-slate-400">
                Subject % vs {settings.attendanceThreshold}% threshold
              </p>
            </div>
            <Link
              to="/attendance"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-blue-300 transition hover:border-blue-500/40 hover:text-white"
            >
              Full Log <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {currentSemSubjects.length > 0 ? (
            <>
              <AttendanceOverviewChart
                subjects={currentSemSubjects}
                threshold={settings.attendanceThreshold}
                height={235}
              />
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs">
                {lowAttendanceSubjects.length === 0 ? (
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>All {totalSubjects} subjects are above {settings.attendanceThreshold}%.</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-rose-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      {lowAttendanceSubjects.length} subject(s) below {settings.attendanceThreshold}%.
                    </span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex h-[235px] items-center justify-center text-sm text-slate-500">
              No subjects added for Semester {activeStudent.currentSemester} yet.
            </div>
          )}
        </div>
      </section>

      {/* ── Notes & Subjects Snapshot ─────────────────────────────────────── */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Academic Notes / Updates */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Academic Notes
              </h2>
              <p className="text-xs text-slate-400">Your latest saved notes and reminders</p>
            </div>
            <Clock className="h-4 w-4 text-slate-500" />
          </div>

          {notes.length > 0 ? (
            <div className="space-y-3">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="flex items-start gap-3.5 rounded-xl border border-slate-800/70 bg-slate-900/50 p-3.5 transition hover:border-purple-500/30 hover:bg-slate-900/80"
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/80">
                    {getUpdateIcon(note.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-white">{note.title}</p>
                      {note.subjectCode && (
                        <span className="shrink-0 text-[11px] text-purple-400">{note.subjectCode}</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {note.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-slate-500">
              <Info className="h-6 w-6" />
              <p className="text-sm">No notes yet.</p>
              <p className="text-xs">Add notes from the Profile or Marks pages.</p>
            </div>
          )}
        </div>

        {/* Current Semester Subjects Snapshot */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Current Subjects
              </h2>
              <p className="text-xs text-slate-400">Sem {activeStudent.currentSemester} quick overview</p>
            </div>
            <Link
              to="/marks"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-purple-300 transition hover:border-purple-500/40 hover:text-white"
            >
              All Marks <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {currentSemSubjects.length > 0 ? (
            <div className="space-y-2.5">
              {currentSemSubjects.map((subject) => {
                const { obtained, maximum, percentage, grade } = getSubjectTotals(subject)
                return (
                  <div
                    key={subject.id || subject.code}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/70 bg-slate-900/50 px-4 py-3 transition hover:border-blue-500/30"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-purple-300">{subject.code}</span>
                        <span className="truncate text-sm font-medium text-white">{subject.name}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {subject.credits} Cr
                        {subject.instructor ? ` • ${subject.instructor}` : ''}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-bold text-white">
                          {maximum > 0 ? `${obtained}/${maximum}` : '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">{percentage}%</p>
                      </div>
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-500/15 text-xs font-bold text-purple-200">
                        {grade.letter}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-slate-500">
              <BookOpen className="h-6 w-6" />
              <p className="text-sm">No subjects added yet.</p>
              <Link to="/attendance" className="text-xs text-purple-400 hover:underline">
                Add your first subject →
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
