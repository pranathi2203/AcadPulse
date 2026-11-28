
import { useState } from 'react'
import {
  Mail,
  Phone,
  MapPin,
  UserCheck,
  GraduationCap,
  Calendar,
  BookOpen,
  Award,
  Edit3,
  Save,
  X,
  Lock,
} from 'lucide-react'
import { useStudent } from '../context/StudentContext'
import {
  computeAcademicSummary,
  getInitials,
} from '../utils/academicCalculations'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge } from '../components/ui/Badge'

const GRADIENT_OPTIONS = [
  'from-purple-500 to-blue-500',
  'from-blue-500 to-cyan-400',
  'from-violet-600 to-fuchsia-500',
  'from-indigo-500 to-purple-500',
  'from-emerald-500 to-teal-500',
  'from-rose-500 to-pink-500',
]

export function ProfilePage() {
  const {
    activeStudent,
    students,
    activeStudentId,
    setActiveStudentId,
    updateStudentProfile,
    isDemoMode,
    session,
  } = useStudent()

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (!activeStudent) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <GraduationCap className="h-12 w-12 text-purple-400" />
        <p className="text-sm text-slate-400">
          No student selected. Add a student to get started.
        </p>
      </div>
    )
  }

  const summary = computeAcademicSummary(activeStudent)
  const { cgpa, totalCredits, semesters } = summary

  const displayName = activeStudent.fullName || activeStudent.name || 'Student'
  const initials = getInitials(displayName)
  const gradient = activeStudent.avatarGradient || GRADIENT_OPTIONS[0]

  const semesterProgress = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        (Number(activeStudent.currentSemester) /
          Number(activeStudent.totalSemesters || 8)) *
          100,
      ),
    ),
  )

  const canEdit = !isDemoMode &&
    session?.loggedInStudentId === activeStudent.id

  const startEdit = () => {
    setForm({
      fullName: activeStudent.fullName || activeStudent.name || '',
      rollNumber: activeStudent.rollNumber || '',
      email: activeStudent.email || '',
      branch: activeStudent.branch || activeStudent.department || '',
      section: activeStudent.section || '',
      academicYear: activeStudent.academicYear || activeStudent.batch || '',
      currentSemester: activeStudent.currentSemester || 1,
      totalSemesters: activeStudent.totalSemesters || 8,
      bio: activeStudent.bio || '',
      phone: activeStudent.phone || '',
      advisor: activeStudent.advisor || '',
      campusLocation: activeStudent.campusLocation || '',
      avatarGradient: activeStudent.avatarGradient || GRADIENT_OPTIONS[0],
    })

    setError('')
    setSaved(false)
    setEditing(true)
  }

  const saveEdit = async () => {
    if (saving) return

    if (!form.fullName?.trim()) {
      setError('Please enter your full name.')
      return
    }

    const currentSemester = Number(form.currentSemester)
    const totalSemesters = Number(form.totalSemesters)

    if (
      !Number.isInteger(currentSemester) ||
      !Number.isInteger(totalSemesters) ||
      currentSemester < 1 ||
      totalSemesters < 1 ||
      currentSemester > totalSemesters
    ) {
      setError('Please enter valid semester numbers.')
      return
    }

    setSaving(true)
    setError('')
    setSaved(false)

    try {
      await updateStudentProfile(activeStudent.id, {
        fullName: form.fullName,
        name: form.fullName,
        rollNumber: form.rollNumber,
        branch: form.branch,
        department: form.branch,
        section: form.section,
        academicYear: form.academicYear,
        batch: form.academicYear,
        currentSemester,
        totalSemesters,
        bio: form.bio,
        phone: form.phone,
        advisor: form.advisor,
        campusLocation: form.campusLocation,
        avatarGradient: form.avatarGradient,
      })

      setEditing(false)
      setSaved(true)
    } catch (err) {
      console.error('Profile update failed:', err)
      setError(err.message || 'Could not save your profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const f = (key) => form[key] ?? ''

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Student identity, academic enrollment, and degree progress overview."
        action={
          <div className="flex items-center gap-2">
            <Badge variant="purple">{activeStudent.rollNumber}</Badge>
            {isDemoMode && <Badge variant="amber">Demo</Badge>}
          </div>
        }
      />

      {saved && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
          ✓ Profile saved successfully!
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 shadow-xl">
        <div className="relative h-32 bg-gradient-to-r from-purple-700/40 via-indigo-700/35 to-blue-700/40">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(168,85,247,0.35),transparent_55%)]" />
        </div>

        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex items-end gap-4">
              <div
                className={`flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-[#0d1424] bg-gradient-to-br ${gradient} font-display text-2xl font-bold text-white shadow-xl`}
              >
                {initials}
              </div>

              <div className="pb-1">
                <h2 className="font-display text-2xl font-bold text-white">
                  {displayName}
                </h2>
                <p className="text-sm text-slate-300">
                  {activeStudent.branch || activeStudent.program || 'No branch set'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="blue">
                Semester {activeStudent.currentSemester}
              </Badge>
              <Badge variant="emerald">CGPA {cgpa.toFixed(2)}</Badge>

              {activeStudent.section && (
                <Badge variant="default">{activeStudent.section}</Badge>
              )}

              {canEdit && !editing && (
                <button
                  type="button"
                  onClick={startEdit}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-purple-500/50 hover:text-white"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Profile
                </button>
              )}

              {!canEdit && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Lock className="h-3.5 w-3.5" />
                  Read only
                </span>
              )}
            </div>
          </div>

          {!editing ? (
            <p className="mt-5 max-w-3xl text-sm leading-relaxed text-slate-300">
              {activeStudent.bio || 'No bio added yet.'}
            </p>
          ) : (
            <textarea
              value={f('bio')}
              onChange={(e) =>
                setForm((p) => ({ ...p, bio: e.target.value }))
              }
              rows={2}
              placeholder="Short bio..."
              className="mt-5 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
            />
          )}

          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-300">
                Degree Progress — Semester {activeStudent.currentSemester} of{' '}
                {activeStudent.totalSemesters || 8}
              </span>
              <span className="text-purple-300">{semesterProgress}%</span>
            </div>

            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-500"
                style={{ width: `${semesterProgress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {editing ? (
          <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg lg:col-span-12">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                Edit Profile Details
              </h3>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={saveEdit}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditing(false)
                    setError('')
                  }}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { key: 'fullName', label: 'Full Name', type: 'text' },
                { key: 'rollNumber', label: 'Roll Number', type: 'text' },
                { key: 'email', label: 'Email Address', type: 'email', readOnly: true },
                { key: 'phone', label: 'Phone', type: 'text' },
                { key: 'branch', label: 'Branch / Department', type: 'text' },
                { key: 'section', label: 'Section', type: 'text' },
                { key: 'academicYear', label: 'Academic Year (e.g. 2023-2027)', type: 'text' },
                { key: 'currentSemester', label: 'Current Semester', type: 'number' },
                { key: 'totalSemesters', label: 'Total Semesters', type: 'number' },
                { key: 'advisor', label: 'Faculty Advisor', type: 'text' },
                { key: 'campusLocation', label: 'Campus Location', type: 'text' },
              ].map(({ key, label, type, readOnly }) => (
                <div key={key}>
                  <label className="mb-1.5 block text-xs font-medium text-slate-400">
                    {label}
                  </label>

                  <input
                    type={type}
                    value={f(key)}
                    readOnly={readOnly}
                    min={type === 'number' ? 1 : undefined}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, [key]: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none read-only:cursor-not-allowed read-only:opacity-60"
                  />

                  {readOnly && (
                    <p className="mt-1 text-[10px] text-slate-500">
                      Email changes must be made through account settings.
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-xs font-medium text-slate-400">
                Avatar Gradient
              </label>

              <div className="flex flex-wrap gap-2">
                {GRADIENT_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      setForm((p) => ({ ...p, avatarGradient: g }))
                    }
                    className={`h-8 w-8 rounded-lg bg-gradient-to-br ${g} ring-2 ring-offset-2 ring-offset-[#0d1424] transition ${
                      f('avatarGradient') === g
                        ? 'ring-purple-400'
                        : 'ring-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg lg:col-span-7">
              <h3 className="font-display mb-4 text-lg font-semibold text-white">
                Academic & Contact Information
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { icon: Mail, label: 'Email', value: activeStudent.email || '—' },
                  { icon: Phone, label: 'Phone', value: activeStudent.phone || '—' },
                  {
                    icon: GraduationCap,
                    label: 'Branch',
                    value: activeStudent.branch || activeStudent.department || '—',
                  },
                  {
                    icon: Calendar,
                    label: 'Academic Year',
                    value: activeStudent.academicYear || activeStudent.batch || '—',
                  },
                  {
                    icon: UserCheck,
                    label: 'Faculty Advisor',
                    value: activeStudent.advisor || '—',
                  },
                  {
                    icon: MapPin,
                    label: 'Campus Location',
                    value: activeStudent.campusLocation || '—',
                  },
                  {
                    icon: BookOpen,
                    label: 'Total Subjects',
                    value: `${(activeStudent.subjects || []).length} enrolled`,
                  },
                  {
                    icon: Award,
                    label: 'Total Credits',
                    value: `${totalCredits} credits`,
                  },
                ].map((item) => {
                  const Icon = item.icon

                  return (
                    <div
                      key={item.label}
                      className="flex items-start gap-3 rounded-xl border border-slate-800/70 bg-slate-900/50 p-3.5"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-500/15 text-purple-300">
                        <Icon className="h-4 w-4" />
                      </div>

                      <div className="min-w-0">
                        <p className="text-[11px] font-medium uppercase text-slate-400">
                          {item.label}
                        </p>
                        <p className="mt-0.5 truncate text-sm font-medium text-white">
                          {item.value}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
                <h3 className="font-display mb-1 text-lg font-semibold text-white">
                  Switch Student
                </h3>

                <p className="mb-4 text-xs text-slate-400">
                  {isDemoMode
                    ? 'Preview any demo student across the entire app.'
                    : 'Your account displays only your own registered profile.'}
                </p>

                {students.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No students registered yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {students.map((stu) => {
                      const isSelected = stu.id === activeStudentId
                      const stuName = stu.fullName || stu.name || 'Student'
                      const stuInitials = getInitials(stuName)
                      const stuGradient =
                        stu.avatarGradient || GRADIENT_OPTIONS[0]

                      return (
                        <button
                          key={stu.id}
                          type="button"
                          onClick={() => {
                            if (isDemoMode) setActiveStudentId(stu.id)
                          }}
                          disabled={!isDemoMode}
                          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                            isSelected
                              ? 'border-purple-500/50 bg-purple-500/15 text-white'
                              : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${stuGradient} text-xs font-bold text-white`}
                            >
                              {stuInitials}
                            </div>

                            <div>
                              <p className="text-sm font-medium">{stuName}</p>
                              <p className="text-[11px] text-slate-400">
                                {stu.rollNumber}
                                {stu.isDemo ? ' • DEMO' : ''}
                              </p>
                            </div>
                          </div>

                          {isSelected && (
                            <Badge variant="purple">Active</Badge>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {semesters.length > 0 && (
                <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
                  <h3 className="font-display mb-3 text-base font-semibold text-white">
                    Semester SGPA at a Glance
                  </h3>

                  <div className="space-y-2">
                    {semesters.map((sem) => (
                      <div
                        key={sem.semester}
                        className="flex items-center justify-between rounded-lg bg-slate-900/50 px-3 py-2 text-xs"
                      >
                        <span className="text-slate-400">
                          {sem.label} — {sem.term}
                        </span>

                        <span
                          className={`font-semibold ${
                            sem.source === 'none'
                              ? 'text-slate-500'
                              : 'text-purple-300'
                          }`}
                        >
                          {sem.source === 'none' ? '—' : sem.sgpa.toFixed(2)}

                          {sem.source === 'manual' && (
                            <span className="ml-1 text-[10px] text-slate-500">
                              (manual)
                            </span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
