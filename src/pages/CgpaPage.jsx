
import { useState } from 'react'
import {
  Award,
  Calculator,
  Layers,
  TrendingUp,
  Info,
  Save,
  X,
  Edit3,
  History,
} from 'lucide-react'
import { useStudent } from '../context/StudentContext'
import { computeAcademicSummary } from '../utils/academicCalculations'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { Badge } from '../components/ui/Badge'
import { PerformanceChart } from '../components/charts/PerformanceChart'

export function CgpaPage() {
  const {
    activeStudent,
    settings,
    updateSemesterRecord,
    updateGpaSettings,
    isDemoMode,
  } = useStudent()

  const [projectedSgpa, setProjectedSgpa] = useState(8.5)
  const [nextCredits, setNextCredits] = useState(22)
  const [editingRow, setEditingRow] = useState(null)
  const [editValues, setEditValues] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')
  const [manualCgpaDraft, setManualCgpaDraft] = useState('')
  const [manualCgpaTouched, setManualCgpaTouched] = useState(false)

  if (!activeStudent) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-400 text-sm">
        No student selected.
      </div>
    )
  }

  const summary = computeAcademicSummary(
    activeStudent,
    settings?.gradingRules,
  )

  const {
    cgpa,
    currentSgpa,
    currentSgpaSource,
    semesters,
    totalCredits,
    cgpaSource,
    autoCgpa,
    manualCgpa: manualCgpaVal,
  } = summary

  const mode = activeStudent?.gpaSettings?.mode || 'hybrid'
  const targetCgpa = settings?.targetCgpa ?? 8.5

  const projectedCgpa = Number(
    (
      totalCredits > 0
        ? ((cgpa * totalCredits + projectedSgpa * nextCredits) /
            (totalCredits + nextCredits))
        : projectedSgpa
    ).toFixed(2),
  )

  const getSemesterRecord = (semesterNum) =>
    (activeStudent.semesterRecords || []).find(
      (r) => Number(r.semester) === Number(semesterNum),
    )

  const getStatus = (sem) => {
    const record = getSemesterRecord(sem.semester)

    if (record?.status) return record.status
    if (sem.source !== 'none') return 'completed'

    if (
      Number(sem.semester) ===
      Number(activeStudent.currentSemester)
    ) {
      return 'ongoing'
    }

    return 'upcoming'
  }

  const statusLabel = {
    completed: 'Completed',
    'completed-results-awaited': 'Results Awaited',
    ongoing: 'Ongoing',
    upcoming: 'Upcoming',
  }

  const handleManualCgpa = async (value) => {
    if (isDemoMode || isSaving) return

    const parsed =
      value === '' || value === null ? null : Number(value)

    if (
      parsed !== null &&
      (!Number.isFinite(parsed) || parsed < 0 || parsed > 10)
    ) {
      return
    }

    setIsSaving(true)
    setSaveError('')
    setSaveMessage('Saving CGPA...')

    try {
      await updateGpaSettings(activeStudent.id, {
        manualCgpa: parsed,
      })
      setManualCgpaTouched(false)
      setSaveMessage('CGPA saved successfully.')
    } catch (error) {
      setSaveMessage('')
      setSaveError(error?.message || 'Could not save CGPA. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleModeChange = async (newMode) => {
    if (isDemoMode || isSaving || mode === newMode) return

    setIsSaving(true)
    setSaveError('')
    setSaveMessage('Saving GPA mode...')

    try {
      await updateGpaSettings(activeStudent.id, {
        mode: newMode,
      })
      setSaveMessage('GPA mode saved successfully.')
    } catch (error) {
      setSaveMessage('')
      setSaveError(error?.message || 'Could not save GPA mode. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  // Create initial semester records without overwriting existing data.
  const setupSemesterHistory = async () => {
    if (isDemoMode || isSaving) return

    const confirmed = window.confirm(
      'Create semester records for this student? Existing semester data will be preserved.',
    )

    if (!confirmed) return

    const currentSemester =
      Number(activeStudent.currentSemester) || 1

    const existingRecords = activeStudent.semesterRecords || []

    const lastSemester = Math.max(
      8,
      currentSemester,
      ...existingRecords.map((r) => Number(r.semester) || 0),
    )

    setIsSaving(true)
    setSaveError('')
    setSaveMessage('Setting up semester history...')

    try {
      for (let i = 1; i <= lastSemester; i++) {
        const alreadyExists = existingRecords.some(
          (r) => Number(r.semester) === i,
        )

        if (alreadyExists) continue

        await updateSemesterRecord(activeStudent.id, i, {
          term: `Semester ${i}`,
          credits: 0,
          manualSgpa: null,
          status:
            i < currentSemester
              ? 'completed'
              : i === currentSemester
                ? 'ongoing'
                : 'upcoming',
        })
      }

      setSaveMessage('Semester history saved successfully.')
    } catch (error) {
      setSaveMessage('')
      setSaveError(error?.message || 'Could not set up semester history. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  // Add the next semester automatically.
  const addSemester = async () => {
    if (isDemoMode || isSaving) return

    const existingNumbers = [
      ...(activeStudent.semesterRecords || []).map((r) =>
        Number(r.semester) || 0,
      ),
      ...semesters.map((s) => Number(s.semester) || 0),
      Number(activeStudent.currentSemester) || 1,
    ]

    const nextSemester = Math.max(0, ...existingNumbers) + 1

    setIsSaving(true)
    setSaveError('')
    setSaveMessage(`Adding Semester ${nextSemester}...`)

    try {
      await updateSemesterRecord(activeStudent.id, nextSemester, {
        term: `Semester ${nextSemester}`,
        credits: 0,
        manualSgpa: null,
        status: 'upcoming',
      })
      setSaveMessage(`Semester ${nextSemester} added successfully.`)
    } catch (error) {
      setSaveMessage('')
      setSaveError(error?.message || 'Could not add semester. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const startEditing = (sem) => {
    const record = getSemesterRecord(sem.semester)

    setEditingRow(sem.semester)

    setEditValues({
      credits: record?.credits ?? sem.credits ?? 0,
      sgpa: record?.manualSgpa ?? '',
      status: getStatus(sem),
    })
  }

  const saveSemester = async (semesterNum) => {
    if (isDemoMode || isSaving) return

    const credits = Number(editValues.credits)

    const sgpa =
      editValues.sgpa === ''
        ? null
        : Number(editValues.sgpa)

    if (!Number.isFinite(credits) || credits < 0) {
      alert('Please enter valid credits.')
      return
    }

    if (
      sgpa !== null &&
      (!Number.isFinite(sgpa) || sgpa < 0 || sgpa > 10)
    ) {
      alert('SGPA must be between 0 and 10.')
      return
    }

    setIsSaving(true)
    setSaveError('')
    setSaveMessage(`Saving Semester ${semesterNum}...`)

    try {
      await updateSemesterRecord(activeStudent.id, semesterNum, {
        credits,
        manualSgpa: sgpa,
        status: editValues.status,
        term: `Semester ${semesterNum}`,
      })

      setEditingRow(null)
      setSaveMessage(`Semester ${semesterNum} saved successfully.`)
    } catch (error) {
      setSaveMessage('')
      setSaveError(error?.message || 'Could not save semester. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="CGPA & Semester Transcript"
        description="Track cumulative GPA, credit distribution, and simulate next-semester targets."
        action={
          <div className="flex flex-wrap gap-2">
            {['automatic', 'hybrid', 'manual'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleModeChange(m)}
                disabled={isDemoMode || isSaving}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  mode === m
                    ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow'
                    : 'border border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white disabled:opacity-50'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        }
      />

      {!isDemoMode && (saveMessage || saveError) && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-2 text-xs ${
            saveError
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {saveError || saveMessage}
        </div>
      )}

      {isDemoMode && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <Info className="h-4 w-4 shrink-0" />
          Demo Mode — GPA mode switching and manual entries are disabled.
        </div>
      )}

      {/* Semester history controls */}
      {!isDemoMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-500/25 bg-blue-500/5 p-4">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Semester History
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Manage semester records for the selected student.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={setupSemesterHistory}
              disabled={isSaving}
              className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <History className="h-4 w-4" />
              Set Up History
            </button>

            <button
              type="button"
              onClick={addSemester}
              disabled={isSaving}
              className="rounded-lg bg-purple-600 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-500"
            >
              + Add Semester
            </button>
          </div>
        </div>
      )}

      {/* Summary cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Cumulative CGPA"
          value={cgpa.toFixed(2)}
          subtitle={`Goal: ${targetCgpa.toFixed(2)} • Source: ${cgpaSource}`}
          trend={cgpa >= targetCgpa ? 'Goal Achieved ✓' : 'In Progress'}
          icon={Award}
          accent="purple"
        />

        <StatCard
          title={`Sem ${activeStudent.currentSemester} SGPA`}
          value={
            currentSgpaSource === 'none'
              ? '—'
              : currentSgpa.toFixed(2)
          }
          subtitle={`Semester ${activeStudent.currentSemester}`}
          trend={
            currentSgpaSource === 'none'
              ? 'Results awaited'
              : currentSgpaSource === 'manual'
                ? 'Manual entry'
                : 'Auto-calculated'
          }
          icon={TrendingUp}
          accent="blue"
        />

        <StatCard
          title="Total Credits"
          value={totalCredits}
          subtitle={`Across ${semesters.filter((s) => s.source !== 'none').length} semester(s)`}
          icon={Layers}
          accent="indigo"
        />
      </section>

      {/* Chart and CGPA planner */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg lg:col-span-7">
          <h2 className="font-display text-lg font-semibold text-white">
            Semester-by-Semester SGPA Curve
          </h2>

          <p className="mb-4 text-xs text-slate-400">
            Academic trajectory across recorded semesters
          </p>

          {semesters.filter((s) => s.source !== 'none').length > 0 ? (
            <PerformanceChart semesters={semesters} height={280} />
          ) : (
            <div className="flex h-[280px] items-center justify-center text-sm text-slate-500">
              No SGPA data yet. Enter semester SGPA values below.
            </div>
          )}
        </div>

        {/* What-if planner */}
        <div className="rounded-2xl border border-purple-500/25 bg-gradient-to-br from-[#121930] to-[#0c1324] p-5 shadow-lg lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
              <Calculator className="h-4 w-4" />
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                What-If CGPA Planner
              </h2>
              <p className="text-xs text-slate-400">
                Simulate Semester {Number(activeStudent.currentSemester) + 1} impact
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <div className="mb-2 flex justify-between text-xs">
                <span className="text-slate-300">Expected Next SGPA</span>
                <span className="font-bold text-purple-300">
                  {projectedSgpa.toFixed(2)}
                </span>
              </div>

              <input
                type="range"
                min="6"
                max="10"
                step="0.05"
                value={projectedSgpa}
                onChange={(e) =>
                  setProjectedSgpa(Number(e.target.value))
                }
                className="w-full accent-purple-500"
              />
            </div>

            <div>
              <div className="mb-2 flex justify-between text-xs">
                <span className="text-slate-300">Next Semester Credits</span>
                <span className="font-bold text-blue-300">
                  {nextCredits} credits
                </span>
              </div>

              <input
                type="range"
                min="12"
                max="30"
                step="1"
                value={nextCredits}
                onChange={(e) =>
                  setNextCredits(Number(e.target.value))
                }
                className="w-full accent-blue-500"
              />
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
              <p className="text-xs font-medium uppercase text-slate-400">
                Projected New CGPA
              </p>

              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-display text-3xl font-bold text-white">
                  {projectedCgpa.toFixed(2)}
                </span>

                <Badge variant={projectedCgpa >= cgpa ? 'emerald' : 'amber'}>
                  {projectedCgpa >= cgpa ? '+' : ''}
                  {(projectedCgpa - cgpa).toFixed(2)} change
                </Badge>
              </div>
            </div>

            {!isDemoMode &&
              (mode === 'manual' || mode === 'hybrid') && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Manual CGPA Override
                    <span className="text-slate-500">
                      {' '}(overrides calculated value)
                    </span>
                  </label>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step="0.01"
                      value={
                        manualCgpaTouched
                          ? manualCgpaDraft
                          : manualCgpaVal ?? ''
                      }
                      onChange={(e) => {
                        setManualCgpaDraft(e.target.value)
                        setManualCgpaTouched(true)
                      }}
                      onBlur={() => {
                        if (manualCgpaTouched) {
                          handleManualCgpa(manualCgpaDraft)
                        }
                      }}
                      placeholder="e.g. 8.75"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
                    />

                    {(manualCgpaTouched
                      ? manualCgpaDraft !== ''
                      : manualCgpaVal !== null &&
                        manualCgpaVal !== undefined) && (
                        <button
                          type="button"
                          onClick={() => {
                            setManualCgpaDraft('')
                            setManualCgpaTouched(false)
                            handleManualCgpa('')
                          }}
                          disabled={isSaving}
                          className="rounded-lg border border-rose-500/30 bg-rose-500/15 p-2 text-rose-300 hover:bg-rose-500/25"
                          title="Clear manual CGPA"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                  </div>

                  <p className="mt-1 text-[11px] text-slate-500">
                    Calculated CGPA: {autoCgpa.toFixed(2)} · Manual:{' '}
                    {manualCgpaVal !== null
                      ? manualCgpaVal
                      : 'not set'}
                  </p>
                </div>
              )}
          </div>
        </div>
      </section>

      {/* Semester transcript */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
        <div className="mb-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Semester Transcript
          </h2>

          <p className="text-xs text-slate-400">
            Edit credits, SGPA and academic status for each semester.
          </p>
        </div>

        {semesters.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No semester records yet. Set up your semester history to begin.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-semibold uppercase text-slate-400">
                  <th className="pb-3 pr-4">Semester</th>
                  <th className="pb-3 px-4">Status</th>
                  <th className="pb-3 px-4 text-center">Credits</th>
                  <th className="pb-3 px-4 text-center">Attendance</th>
                  <th className="pb-3 px-4 text-center">Auto SGPA</th>
                  <th className="pb-3 px-4 text-center">Effective SGPA</th>
                  <th className="pb-3 pl-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/70">
                {semesters.map((sem) => {
                  const isEditing = editingRow === sem.semester
                  const status = getStatus(sem)

                  return (
                    <tr
                      key={sem.semester}
                      className="transition hover:bg-slate-900/40"
                    >
                      <td className="py-3.5 pr-4 font-semibold text-white">
                        {sem.label}
                      </td>

                      <td className="px-4 py-3.5">
                        {isEditing ? (
                          <select
                            value={editValues.status}
                            onChange={(e) =>
                              setEditValues({
                                ...editValues,
                                status: e.target.value,
                              })
                            }
                            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
                          >
                            <option value="completed">Completed</option>
                            <option value="completed-results-awaited">
                              Results Awaited
                            </option>
                            <option value="ongoing">Ongoing</option>
                            <option value="upcoming">Upcoming</option>
                          </select>
                        ) : (
                          <Badge
                            variant={
                              status === 'completed'
                                ? 'emerald'
                                : status === 'completed-results-awaited'
                                  ? 'amber'
                                  : status === 'ongoing'
                                    ? 'blue'
                                    : 'purple'
                            }
                          >
                            {statusLabel[status] || status}
                          </Badge>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-center text-slate-300">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            value={editValues.credits}
                            onChange={(e) =>
                              setEditValues({
                                ...editValues,
                                credits: e.target.value,
                              })
                            }
                            className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-center text-xs text-white"
                          />
                        ) : (
                          sem.credits > 0 ? sem.credits : '—'
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-center text-blue-300">
                        {sem.attendanceRate > 0
                          ? `${sem.attendanceRate}%`
                          : '—'}
                      </td>

                      <td className="px-4 py-3.5 text-center text-slate-400">
                        {sem.autoSgpa !== null
                          ? sem.autoSgpa.toFixed(2)
                          : '—'}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            max="10"
                            step="0.01"
                            value={editValues.sgpa}
                            onChange={(e) =>
                              setEditValues({
                                ...editValues,
                                sgpa: e.target.value,
                              })
                            }
                            placeholder="SGPA"
                            className="w-20 rounded-lg border border-purple-500 bg-slate-900 px-2 py-1 text-center text-xs text-white"
                          />
                        ) : (
                          <Badge
                            variant={sem.sgpa >= 9 ? 'purple' : 'blue'}
                          >
                            {sem.source === 'none'
                              ? '—'
                              : sem.sgpa.toFixed(2)}
                          </Badge>
                        )}
                      </td>

                      <td className="py-3.5 pl-4 text-right">
                        {!isDemoMode &&
                          (isEditing ? (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => saveSemester(sem.semester)}
                                disabled={isSaving}
                                className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 p-1.5 text-emerald-300 hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                                title="Save"
                              >
                                <Save className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setEditingRow(null)}
                                disabled={isSaving}
                                className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-400"
                                title="Cancel"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditing(sem)}
                              className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:text-white"
                              title="Edit semester"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          ))}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
