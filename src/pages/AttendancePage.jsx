
import { useState, useMemo } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import {
  CalendarCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  PlusCircle,
  Pencil,
  Trash2,
  X,
  Save,
} from 'lucide-react'
import { useStudent } from '../context/StudentContext'
import {
  calculateAverageAttendance,
  getAttendanceStatus,
  getClassesNeededForThreshold,
  getSubjectTotals,
  computeAcademicSummary,
  DEFAULT_ASSESSMENTS,
} from '../utils/academicCalculations'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { AttendanceOverviewChart } from '../components/charts/AttendanceOverviewChart'

function MonthlyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0f172a]/95 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-slate-300">{label}</p>
      <p className="mt-0.5 font-bold text-blue-300">
        {payload[0].value}% attendance
      </p>
    </div>
  )
}

function EmptyState({ onAdd }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 py-16 text-center">
      <CalendarCheck className="mb-3 h-10 w-10 text-purple-400/60" />
      <p className="font-display text-lg font-semibold text-white">
        No subjects added yet
      </p>
      <p className="mt-1 max-w-xs text-sm text-slate-400">
        Add your subjects to start tracking attendance. Each subject can have its own class count.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:brightness-110"
      >
        <PlusCircle className="h-4 w-4" />
        Add First Subject
      </button>
    </div>
  )
}

const BLANK_SUBJECT = {
  code: '',
  name: '',
  credits: 3,
  category: 'Core',
  instructor: '',
  attendedClasses: 0,
  totalClasses: 0,
  assessments: DEFAULT_ASSESSMENTS,
}

function SubjectModal({ subject, onSave, onClose, saving, error }) {
  const [form, setForm] = useState(() =>
    subject
      ? {
          code: subject.code || '',
          name: subject.name || '',
          credits: subject.credits || 3,
          category: subject.category || 'Core',
          instructor: subject.instructor || '',
          attendedClasses: subject.attendedClasses ?? 0,
          totalClasses: subject.totalClasses ?? 0,
        }
      : { ...BLANK_SUBJECT },
  )

  const attended = Number(form.attendedClasses)
  const total = Number(form.totalClasses)

  const pct =
    total > 0
      ? Math.round((attended / total) * 1000) / 10
      : 0

  const validationError =
    attended < 0 || total < 0
      ? 'Class counts cannot be negative.'
      : attended > total
        ? 'Classes attended cannot exceed total classes.'
        : ''

  const handleChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.code.trim() || !form.name.trim() || validationError || saving) {
      return
    }

    await onSave({
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      credits: Number(form.credits) || 3,
      category: form.category,
      instructor: form.instructor.trim(),
      attendedClasses: attended || 0,
      totalClasses: total || 0,
      assessments: subject?.assessments || DEFAULT_ASSESSMENTS,
      semester: subject?.semester,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0d1424] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="font-display text-lg font-semibold text-white">
            {subject ? 'Edit Subject' : 'Add Subject'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Subject Code *
              </label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => handleChange('code', e.target.value)}
                placeholder="e.g. CS501"
                required
                disabled={saving}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
                disabled={saving}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
              >
                <option>Core</option>
                <option>Elective</option>
                <option>Lab</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Subject Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g. Operating Systems"
              required
              disabled={saving}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Credits
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={form.credits}
                onChange={(e) => handleChange('credits', e.target.value)}
                disabled={saving}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Instructor
              </label>
              <input
                type="text"
                value={form.instructor}
                onChange={(e) => handleChange('instructor', e.target.value)}
                placeholder="Faculty name"
                disabled={saving}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Classes Attended
              </label>
              <input
                type="number"
                min="0"
                value={form.attendedClasses}
                onChange={(e) => handleChange('attendedClasses', e.target.value)}
                disabled={saving}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Total Classes
              </label>
              <input
                type="number"
                min="0"
                value={form.totalClasses}
                onChange={(e) => handleChange('totalClasses', e.target.value)}
                disabled={saving}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
          </div>

          {total > 0 && (
            <div className="rounded-xl border border-slate-700 bg-slate-900/50 p-3 text-center text-sm">
              <span className="text-slate-400">Attendance: </span>
              <span className={`font-bold ${pct >= 75 ? 'text-emerald-300' : 'text-rose-300'}`}>
                {pct}%
              </span>
              {pct < 75 && (
                <span className="ml-2 text-xs text-rose-400">
                  ⚠ Below 75% threshold
                </span>
              )}
            </div>
          )}

          {validationError && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {validationError}
            </p>
          )}

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || Boolean(validationError)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : subject ? 'Save Changes' : 'Add Subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function AttendancePage() {
  const {
    activeStudent,
    settings,
    addSubject,
    updateSubject,
    deleteSubject,
    workspaceMode,
  } = useStudent()

  const threshold = settings.attendanceThreshold

  const [modalOpen, setModalOpen] = useState(false)
  const [editingSubject, setEditingSubject] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const subjects = useMemo(() => {
    if (!activeStudent) return []

    return (activeStudent.subjects || []).filter(
      (s) => Number(s.semester) === Number(activeStudent.currentSemester),
    )
  }, [activeStudent])

  const trendData = useMemo(() => {
    if (!activeStudent) return []

    const summary = computeAcademicSummary(activeStudent)

    return summary.semesters.map((sem) => ({
      month: sem.label,
      percentage: sem.attendanceRate,
    }))
  }, [activeStudent])

  const avgAttendance = calculateAverageAttendance(subjects)
  const totalAttended = subjects.reduce(
    (sum, s) => sum + (Number(s.attendedClasses) || 0),
    0,
  )
  const totalClasses = subjects.reduce(
    (sum, s) => sum + (Number(s.totalClasses) || 0),
    0,
  )

  const belowThresholdCount = subjects.filter(
    (s) => getSubjectTotals(s).attendancePercentage < threshold,
  ).length

  const handleAddSubject = () => {
    setEditingSubject(null)
    setError('')
    setNotice('')
    setModalOpen(true)
  }

  const handleEditSubject = (subject) => {
    setEditingSubject(subject)
    setError('')
    setNotice('')
    setModalOpen(true)
  }

  const handleSaveSubject = async (data) => {
    if (!activeStudent || saving) return

    setSaving(true)
    setError('')
    setNotice('')

    try {
      if (editingSubject) {
        await updateSubject(activeStudent.id, editingSubject.id, data)
      } else {
        await addSubject(activeStudent.id, {
          ...data,
          semester: activeStudent.currentSemester,
        })
      }

      setModalOpen(false)
      setEditingSubject(null)
      setNotice(editingSubject ? 'Subject updated successfully!' : 'Subject added successfully!')
    } catch (err) {
      console.error('Attendance save error:', err)
      setError(err?.message || 'Could not save subject. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteSubject = (subject) => {
    setError('')
    setNotice('')
    setConfirmDelete(subject)
  }

  const confirmDeleteSubject = async () => {
    if (!confirmDelete || !activeStudent || deleting) return

    setDeleting(true)
    setError('')

    try {
      await deleteSubject(activeStudent.id, confirmDelete.id)
      setConfirmDelete(null)
      setNotice('Subject deleted successfully!')
    } catch (err) {
      console.error('Attendance delete error:', err)
      setError(err?.message || 'Could not delete subject. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  if (!activeStudent) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <CalendarCheck className="mb-3 h-10 w-10 text-purple-400/60" />
        <p className="text-lg font-semibold text-white">No student selected</p>
        <p className="mt-1 text-sm text-slate-400">
          Go to Settings to add a student account.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Tracker"
        description={`Monitoring subject-wise attendance against your ${threshold}% minimum requirement.`}
        action={
          <button
            type="button"
            onClick={handleAddSubject}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:brightness-110"
          >
            <PlusCircle className="h-4 w-4" />
            Add Subject
          </button>
        }
      />

      {workspaceMode === 'demo' && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-300">
          🧪 <strong>DEMO MODE</strong> — Changes here are temporary. Exit demo mode to manage real student records.
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
          <button
            type="button"
            onClick={() => setNotice('')}
            className="ml-auto text-emerald-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && !modalOpen && !confirmDelete && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {subjects.length === 0 ? (
        <EmptyState onAdd={handleAddSubject} />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Overall Attendance"
              value={`${avgAttendance}%`}
              subtitle={`${totalAttended} of ${totalClasses} classes attended`}
              icon={CalendarCheck}
              accent={avgAttendance >= threshold ? 'emerald' : 'purple'}
            />
            <StatCard
              title="Classes Attended"
              value={totalAttended}
              subtitle={`Missed ${totalClasses - totalAttended} sessions this term`}
              icon={Clock}
              accent="blue"
            />
            <StatCard
              title="Subjects Below Target"
              value={belowThresholdCount}
              subtitle={
                belowThresholdCount === 0
                  ? `All subjects safely above ${threshold}%`
                  : `Requires attention to reach ${threshold}%`
              }
              icon={belowThresholdCount === 0 ? CheckCircle2 : AlertTriangle}
              accent={belowThresholdCount === 0 ? 'emerald' : 'purple'}
            />
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
              <h2 className="font-display text-lg font-semibold text-white">
                Subject Attendance Breakdown
              </h2>
              <p className="mb-4 text-xs text-slate-400">
                Dashed red line indicates the {threshold}% threshold
              </p>
              <AttendanceOverviewChart
                subjects={subjects}
                threshold={threshold}
                height={270}
              />
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
              <h2 className="font-display text-lg font-semibold text-white">
                Semester Attendance Trend
              </h2>
              <p className="mb-4 text-xs text-slate-400">
                Average attendance rate across all recorded semesters
              </p>

              {trendData.length < 2 ? (
                <div className="flex h-[270px] items-center justify-center text-sm text-slate-400">
                  Add marks / attendance across multiple semesters to see the trend.
                </div>
              ) : (
                <div style={{ width: '100%', height: 270 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={trendData}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis
                        dataKey="month"
                        stroke="#64748b"
                        tick={{ fill: '#94a3b8', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[60, 100]}
                        stroke="#64748b"
                        tick={{ fill: '#94a3b8', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<MonthlyTooltip />} />
                      <ReferenceLine
                        y={threshold}
                        stroke="#f43f5e"
                        strokeDasharray="4 4"
                        strokeOpacity={0.7}
                      />
                      <Line
                        type="monotone"
                        dataKey="percentage"
                        stroke="#60a5fa"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#a855f7', strokeWidth: 2, stroke: '#0f172a' }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                Subject-Wise Attendance Details
              </h2>
              <span className="text-xs text-slate-400">
                Semester {activeStudent.currentSemester} · {subjects.length} subjects
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {subjects.map((subject) => {
                const { attendancePercentage } = getSubjectTotals(subject)
                const status = getAttendanceStatus(attendancePercentage, threshold)
                const classesNeeded = getClassesNeededForThreshold(
                  subject.attendedClasses,
                  subject.totalClasses,
                  threshold,
                )

                return (
                  <div
                    key={subject.id || subject.code}
                    className="group rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 transition hover:border-purple-500/35"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-purple-300">
                            {subject.code}
                          </span>
                          <span className="text-xs text-slate-500">
                            • {subject.category}
                          </span>
                        </div>
                        <h3 className="mt-0.5 text-sm font-semibold text-white">
                          {subject.name}
                        </h3>
                        <p className="text-xs text-slate-400">
                          {subject.instructor || 'No instructor'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.badgeClass}`}>
                          {status.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleEditSubject(subject)}
                          className="rounded-lg p-1 text-slate-500 opacity-0 transition hover:bg-slate-800 hover:text-purple-300 group-hover:opacity-100"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubject(subject)}
                          className="rounded-lg p-1 text-slate-500 opacity-0 transition hover:bg-slate-800 hover:text-rose-300 group-hover:opacity-100"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="text-slate-300">
                          {subject.attendedClasses} / {subject.totalClasses} classes
                        </span>
                        <span className="font-bold text-white">
                          {attendancePercentage}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${status.barClass}`}
                          style={{ width: `${Math.min(100, attendancePercentage)}%` }}
                        />
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-400">
                      {classesNeeded > 0 ? (
                        <span className="text-rose-300">
                          Attend next <strong>{classesNeeded}</strong> consecutive class(es) to reach {threshold}%.
                        </span>
                      ) : (
                        <span className="text-emerald-300/90">
                          Meeting target threshold ({threshold}%). Keep up the consistency!
                        </span>
                      )}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>
        </>
      )}

      {modalOpen && (
        <SubjectModal
          subject={editingSubject}
          onSave={handleSaveSubject}
          onClose={() => {
            if (saving) return
            setModalOpen(false)
            setEditingSubject(null)
            setError('')
          }}
          saving={saving}
          error={error}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#0d1424] p-6 shadow-2xl">
            <Trash2 className="mb-3 h-8 w-8 text-rose-400" />
            <h3 className="font-display text-lg font-semibold text-white">
              Delete Subject?
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Are you sure you want to delete{' '}
              <strong className="text-white">{confirmDelete.name}</strong>? All attendance and marks data for this subject will be permanently removed.
            </p>

            {error && (
              <p className="mt-3 text-xs text-rose-300">{error}</p>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  if (deleting) return
                  setConfirmDelete(null)
                  setError('')
                }}
                disabled={deleting}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteSubject}
                disabled={deleting}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
