
import { useState } from 'react'
import {
  RotateCcw,
  Save,
  Bell,
  Sliders,
  CheckCircle2,
  Download,
  DatabaseBackup,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react'
import { useStudent } from '../context/StudentContext'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge } from '../components/ui/Badge'
import { exportBackupJson } from '../utils/exportUtils'

const DEFAULT_SETTINGS = {
  attendanceThreshold: 75,
  targetCgpa: 8.5,
  compactCards: false,
  emailNotifications: true,
  attendanceAlerts: true,
}

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    saveSettings,
    resetSettings,
    realStudents,
    workspaceMode,
    enterDemoMode,
    exitDemoMode,
  } = useStudent()

  const [savedNotice, setSavedNotice] = useState('')
  const [errorNotice, setErrorNotice] = useState('')
  const [saving, setSaving] = useState(false)

  const showSuccess = (message) => {
    setSavedNotice(message)
    setErrorNotice('')
    setTimeout(() => setSavedNotice(''), 2500)
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      setErrorNotice('')
      await saveSettings()
      showSuccess('Your preferences have been saved!')
    } catch (error) {
      setErrorNotice(error.message || 'Could not save your preferences.')
      setSavedNotice('')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    try {
      setSaving(true)
      setErrorNotice('')
      resetSettings()
      await saveSettings(DEFAULT_SETTINGS)
      showSuccess('Default preferences restored!')
    } catch (error) {
      setErrorNotice(error.message || 'Could not reset your preferences.')
      setSavedNotice('')
    } finally {
      setSaving(false)
    }
  }

  const handleExportBackup = () => {
    exportBackupJson({ students: realStudents, settings })
    showSuccess('Backup exported successfully!')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Preferences"
        description="Customize your academic targets, notifications and data preferences."
        action={<Badge variant="emerald">Supabase Connected</Badge>}
      />

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {errorNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
          <div className="mb-5 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Academic Targets
              </h2>
              <p className="text-xs text-slate-400">
                Customize your attendance and CGPA goals
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <div className="mb-2 flex items-center justify-between text-sm">
                <label htmlFor="attendance-threshold" className="font-medium text-slate-200">
                  Minimum Attendance Threshold
                </label>
                <span className="rounded-lg bg-purple-500/20 px-2.5 py-0.5 text-xs font-bold text-purple-300">
                  {settings.attendanceThreshold}%
                </span>
              </div>
              <input
                id="attendance-threshold"
                type="range"
                min="65"
                max="90"
                step="1"
                value={settings.attendanceThreshold}
                onChange={(e) => updateSettings({ attendanceThreshold: Number(e.target.value) })}
                className="w-full accent-purple-500"
              />
              <p className="mt-1 text-xs text-slate-400">
                Subjects falling below this percentage will be highlighted.
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-sm">
                <label htmlFor="target-cgpa" className="font-medium text-slate-200">
                  Target CGPA Goal
                </label>
                <span className="rounded-lg bg-blue-500/20 px-2.5 py-0.5 text-xs font-bold text-blue-300">
                  {Number(settings.targetCgpa).toFixed(1)}
                </span>
              </div>
              <input
                id="target-cgpa"
                type="range"
                min="7.0"
                max="10.0"
                step="0.1"
                value={settings.targetCgpa}
                onChange={(e) => updateSettings({ targetCgpa: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <div>
                <p className="text-sm font-medium text-white">Compact Dashboard Cards</p>
                <p className="text-xs text-slate-400">
                  Reduce vertical padding on KPI stat cards
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.compactCards}
                onChange={(e) => updateSettings({ compactCards: e.target.checked })}
                className="h-4 w-4 accent-purple-500"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Defaults
            </button>
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
            <div className="mb-5 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Notification Preferences
                </h2>
                <p className="text-xs text-slate-400">
                  Customize alert preferences
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
                <div>
                  <p className="text-sm font-medium text-white">Low Attendance Warnings</p>
                  <p className="text-xs text-slate-400">
                    Highlight subjects below your attendance threshold
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.attendanceAlerts}
                  onChange={(e) => updateSettings({ attendanceAlerts: e.target.checked })}
                  className="h-4 w-4 accent-purple-500"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
                <div>
                  <p className="text-sm font-medium text-white">Weekly Academic Summary</p>
                  <p className="text-xs text-slate-400">
                    Preference for weekly academic updates
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.emailNotifications}
                  onChange={(e) => updateSettings({ emailNotifications: e.target.checked })}
                  className="h-4 w-4 accent-purple-500"
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-5">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Demo Mode
            </div>
            <p className="mb-3 text-xs leading-relaxed text-slate-300">
              Preview AcadPulse using fictional student profiles. Demo data is
              separate from your real Supabase account data.
            </p>

            {workspaceMode === 'demo' ? (
              <button
                type="button"
                onClick={exitDemoMode}
                className="rounded-xl border border-amber-500/40 bg-amber-500/20 px-4 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/30"
              >
                Exit Demo Mode
              </button>
            ) : (
              <button
                type="button"
                onClick={enterDemoMode}
                className="rounded-xl border border-amber-500/40 bg-amber-500/20 px-4 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/30"
              >
                Enter Demo Mode
              </button>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
            <DatabaseBackup className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Data Management
            </h2>
            <p className="text-xs text-slate-400">
              Export a backup of your academic records
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportBackup}
          disabled={workspaceMode === 'demo'}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          Export JSON Backup
        </button>

        <p className="mt-3 text-xs text-slate-500">
          Export your currently loaded academic records as a JSON backup.
          Demo mode export is disabled.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Account Security
            </h2>
            <p className="text-xs text-slate-400">
              Your account uses Supabase authentication and database security policies.
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          Your academic records are associated with your account. Database access
          is protected by Row Level Security policies.
        </p>
      </section>
    </div>
  )
}
