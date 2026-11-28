
import { useMemo, useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import {
  Search,
  FileSpreadsheet,
  Trophy,
  Target,
  PlusCircle,
  Pencil,
  Trash2,
  X,
  Save,
  BookOpen,
} from 'lucide-react'
import { useStudent } from '../context/StudentContext'
import {
  getSubjectTotals,
  calculateSGPAFromSubjects,
  DEFAULT_ASSESSMENTS,
  ASSESSMENT_KEYS,
} from '../utils/academicCalculations'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { Badge } from '../components/ui/Badge'

function MarksTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0f172a]/95 px-3.5 py-2.5 text-xs shadow-xl">
      <p className="font-semibold text-white">{label}</p>
      {payload.map((item) => (
        <p key={item.dataKey} className="mt-1 text-slate-300">
          {item.name}: <span className="font-bold text-white">{item.value}</span>
        </p>
      ))}
    </div>
  )
}

function EmptyState({ onAdd }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 py-16 text-center">
      <BookOpen className="mb-3 h-10 w-10 text-purple-400/60" />
      <p className="font-display text-lg font-semibold text-white">
        No subjects added yet
      </p>
      <p className="mt-1 max-w-xs text-sm text-slate-400">
        Add subjects and enter your marks to calculate your SGPA and see your performance breakdown.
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

function AssessmentRow({ assessmentKey, label, value, onChange }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
      <div className="mb-2 flex items-center justify-between">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => onChange(assessmentKey, 'enabled', e.target.checked)}
            className="h-3.5 w-3.5 accent-purple-500"
          />
          {label}
        </label>
        {!value.enabled && (
          <span className="text-xs text-slate-500 italic">Disabled</span>
        )}
      </div>

      {value.enabled && (
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div>
            <p className="mb-1 text-slate-400">Obtained</p>
            <input
              type="number"
              min="0"
              max={value.max}
              value={value.obtained}
              onChange={(e) => onChange(assessmentKey, 'obtained', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-white focus:border-purple-500 focus:outline-none"
            />
          </div>
          <div>
            <p className="mb-1 text-slate-400">Max</p>
            <input
              type="number"
              min="1"
              value={value.max}
              onChange={(e) => onChange(assessmentKey, 'max', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-white focus:border-purple-500 focus:outline-none"
            />
          </div>
          <div>
            <p className="mb-1 text-slate-400">Weight %</p>
            <input
              type="number"
              min="0"
              max="100"
              value={value.weightage}
              onChange={(e) => onChange(assessmentKey, 'weightage', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-white focus:border-purple-500 focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  )
}

function SubjectMarksModal({ subject, currentSemester, onSave, onClose, saving }) {
  const [form, setForm] = useState(() => ({
    code: subject?.code || '',
    name: subject?.name || '',
    credits: subject?.credits || 3,
    category: subject?.category || 'Core',
    instructor: subject?.instructor || '',
    attendedClasses: subject?.attendedClasses || 0,
    totalClasses: subject?.totalClasses || 0,
    assessments: subject?.assessments
      ? JSON.parse(JSON.stringify(subject.assessments))
      : JSON.parse(JSON.stringify(DEFAULT_ASSESSMENTS)),
  }))

  const handleAssessmentChange = (key, field, value) => {
    setForm((prev) => ({
      ...prev,
      assessments: {
        ...prev.assessments,
        [key]: { ...prev.assessments[key], [field]: value },
      },
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.code.trim() || !form.name.trim()) return

    onSave({
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      credits: Number(form.credits) || 3,
      category: form.category,
      instructor: form.instructor.trim(),
      attendedClasses: Math.max(0, Number(form.attendedClasses) || 0),
      totalClasses: Math.max(0, Number(form.totalClasses) || 0),
      assessments: form.assessments,
      semester: subject?.semester || currentSemester,
    })
  }

  const preview = useMemo(() => getSubjectTotals({ ...form }), [form])

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 pt-10 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0d1424] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="font-display text-lg font-semibold text-white">
            {subject ? 'Edit Subject & Marks' : 'Add Subject & Marks'}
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

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto px-5 pb-5 pt-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Subject Code *</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="e.g. CS501"
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
              >
                <option>Core</option>
                <option>Elective</option>
                <option>Lab</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Subject Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Operating Systems"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Credits</label>
              <input
                type="number"
                min="1"
                max="10"
                value={form.credits}
                onChange={(e) => setForm((f) => ({ ...f, credits: Number(e.target.value) }))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Instructor</label>
              <input
                type="text"
                value={form.instructor}
                onChange={(e) => setForm((f) => ({ ...f, instructor: e.target.value }))}
                placeholder="Faculty name"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-purple-300 uppercase tracking-wide">Assessment Marks</p>
            <div className="space-y-2">
              {ASSESSMENT_KEYS.map(({ key, label }) => (
                <AssessmentRow
                  key={key}
                  assessmentKey={key}
                  label={label}
                  value={form.assessments[key] || DEFAULT_ASSESSMENTS[key]}
                  onChange={handleAssessmentChange}
                />
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-purple-500/20 bg-purple-500/10 p-3">
            <p className="mb-1 text-xs font-semibold text-purple-300">Score Preview</p>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-slate-300">{preview.obtained} / {preview.maximum} pts</span>
              <span className="font-bold text-white">{preview.percentage}%</span>
            </div>
          </div>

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
              disabled={saving}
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

export function MarksPage() {
  const {
    activeStudent,
    addSubject,
    updateSubject,
    deleteSubject,
    workspaceMode,
  } = useStudent()

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSubject, setEditingSubject] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [saveError, setSaveError] = useState('')

  const categories = ['All', 'Core', 'Elective', 'Lab']

  const currentSemSubjects = useMemo(() => {
    if (!activeStudent) return []
    return (activeStudent.subjects || []).filter(
      (s) => Number(s.semester) === Number(activeStudent.currentSemester),
    )
  }, [activeStudent])

  const filteredSubjects = useMemo(() => {
    return currentSemSubjects.filter((subject) => {
      const matchesCategory = categoryFilter === 'All' || subject.category === categoryFilter
      const q = searchQuery.trim().toLowerCase()
      const matchesSearch =
        !q ||
        subject.name.toLowerCase().includes(q) ||
        subject.code.toLowerCase().includes(q) ||
        (subject.instructor || '').toLowerCase().includes(q)

      return matchesCategory && matchesSearch
    })
  }, [currentSemSubjects, categoryFilter, searchQuery])

  const overallStats = useMemo(() => {
    let obtained = 0
    let maximum = 0
    let highest = { name: '—', percentage: 0 }

    for (const subject of currentSemSubjects) {
      const totals = getSubjectTotals(subject)
      obtained += totals.obtained
      maximum += totals.maximum

      if (totals.percentage > highest.percentage) {
        highest = { name: subject.code, percentage: totals.percentage }
      }
    }

    const avgPct = maximum > 0 ? ((obtained / maximum) * 100).toFixed(1) : '0.0'
    const computedSgpa = calculateSGPAFromSubjects(currentSemSubjects)

    return { obtained, maximum, avgPct, highest, computedSgpa }
  }, [currentSemSubjects])

  const chartData = currentSemSubjects.map((subject) => {
    const a = subject.assessments || {}

    const internal =
      (a.assignment?.enabled ? (Number(a.assignment.obtained) || 0) : 0) +
      (a.quiz?.enabled ? (Number(a.quiz.obtained) || 0) : 0) +
      (a.midterm?.enabled ? (Number(a.midterm.obtained) || 0) : 0)

    const external = a.endsem?.enabled ? (Number(a.endsem.obtained) || 0) : 0
    const practical = a.practical?.enabled ? (Number(a.practical.obtained) || 0) : 0

    return { code: subject.code, Internal: internal, External: external, Practical: practical }
  })

  const handleAddSubject = () => {
    setSaveError('')
    setEditingSubject(null)
    setModalOpen(true)
  }

  const handleEditSubject = (subject) => {
    setSaveError('')
    setEditingSubject(subject)
    setModalOpen(true)
  }

  const handleSaveSubject = async (data) => {
    setSaving(true)
    setSaveError('')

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
    } catch (error) {
      console.error('Could not save subject:', error)
      setSaveError(error.message || 'Could not save the subject. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const confirmDeleteSubject = async () => {
    if (!confirmDelete) return

    setDeleting(true)
    setSaveError('')

    try {
      await deleteSubject(activeStudent.id, confirmDelete.id)
      setConfirmDelete(null)
    } catch (error) {
      console.error('Could not delete subject:', error)
      setSaveError(error.message || 'Could not delete the subject.')
    } finally {
      setDeleting(false)
    }
  }

  if (!activeStudent) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <BookOpen className="mb-3 h-10 w-10 text-purple-400/60" />
        <p className="text-lg font-semibold text-white">No student selected</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marks & Assessments"
        description={`Internal and external score breakdown for Semester ${activeStudent.currentSemester}.`}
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

      {saveError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {saveError}
        </div>
      )}

      {currentSemSubjects.length === 0 ? (
        <EmptyState onAdd={handleAddSubject} />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              title="Aggregate Score"
              value={`${overallStats.avgPct}%`}
              subtitle={`${overallStats.obtained} / ${overallStats.maximum} total marks`}
              icon={FileSpreadsheet}
              accent="purple"
            />
            <StatCard
              title="Highest Scoring Subject"
              value={`${overallStats.highest.percentage}%`}
              subtitle={`Top subject: ${overallStats.highest.name}`}
              icon={Trophy}
              accent="blue"
            />
            <StatCard
              title="Computed SGPA"
              value={overallStats.computedSgpa.toFixed(2)}
              subtitle="Weighted by subject credits"
              icon={Target}
              accent="emerald"
            />
          </section>

          <section className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
            <h2 className="font-display text-lg font-semibold text-white">
              Assessment Marks Distribution
            </h2>
            <p className="mb-4 text-xs text-slate-400">
              Internal (Assignments + Quizzes + Midterm), End-Semester Exam, and Practical
            </p>

            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="code" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<MarksTooltip />} cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
                  <Bar dataKey="Internal" fill="#a855f7" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="External" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="Practical" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                      categoryFilter === cat
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md'
                        : 'border border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search subject or code..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/80 py-2 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="pb-3 pr-4">Subject</th>
                    <th className="pb-3 px-3">Type</th>
                    <th className="pb-3 px-3 text-center">Credits</th>
                    <th className="pb-3 px-3 text-center">Score</th>
                    <th className="pb-3 px-3 text-center">%</th>
                    <th className="pb-3 pl-3 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800/70">
                  {filteredSubjects.map((subject) => {
                    const { obtained, maximum, percentage } = getSubjectTotals(subject)

                    return (
                      <tr key={subject.id || subject.code} className="group transition hover:bg-slate-900/40">
                        <td className="py-3.5 pr-4">
                          <p className="font-medium text-white">{subject.name}</p>
                          <p className="text-xs text-slate-400">
                            {subject.code} • {subject.instructor || 'No instructor'}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <Badge variant={subject.category === 'Lab' ? 'blue' : 'default'}>
                            {subject.category}
                          </Badge>
                        </td>
                        <td className="px-3 py-3.5 text-center text-slate-300">{subject.credits}</td>
                        <td className="px-3 py-3.5 text-center text-slate-300">
                          <span className="font-semibold text-white">{obtained}</span>
                          <span className="text-xs text-slate-500">/{maximum}</span>
                        </td>
                        <td className="px-3 py-3.5 text-center text-blue-300 font-semibold">
                          {percentage}%
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <div className="flex items-center justify-end gap-1 opacity-0 transition group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => handleEditSubject(subject)}
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-purple-300"
                              title="Edit marks"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(subject)}
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-rose-300"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}

                  {filteredSubjects.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-slate-400">
                        No subjects match your current search or filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {modalOpen && (
        <SubjectMarksModal
          subject={editingSubject}
          currentSemester={activeStudent.currentSemester}
          onSave={handleSaveSubject}
          saving={saving}
          onClose={() => {
            if (saving) return
            setModalOpen(false)
            setEditingSubject(null)
          }}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#0d1424] p-6 shadow-2xl">
            <Trash2 className="mb-3 h-8 w-8 text-rose-400" />
            <h3 className="font-display text-lg font-semibold text-white">Delete Subject?</h3>
            <p className="mt-2 text-sm text-slate-400">
              Permanently delete{' '}
              <strong className="text-white">{confirmDelete.name}</strong> and all its marks data?
              This action cannot be undone.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteSubject}
                disabled={deleting}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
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
