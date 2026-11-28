
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { TrendingUp, Zap, Award, AlertCircle, BarChart2 } from 'lucide-react'
import { useStudent } from '../context/StudentContext'
import { getSubjectTotals, computeAcademicSummary } from '../utils/academicCalculations'
import { PageHeader } from '../components/ui/PageHeader'
import { Badge } from '../components/ui/Badge'

function AnalyticsTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0f172a]/95 px-3.5 py-2.5 text-xs shadow-xl">
      <p className="font-semibold text-white">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="mt-1 text-slate-300">
          {entry.name}:{' '}
          <span className="font-bold text-white">{entry.value}</span>
        </p>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 py-20 text-center">
      <BarChart2 className="mb-3 h-10 w-10 text-purple-400/60" />
      <p className="font-display text-lg font-semibold text-white">
        No data to analyse yet
      </p>
      <p className="mt-1 max-w-xs text-sm text-slate-400">
        Add subjects with marks and attendance data on the Attendance and Marks pages to see
        analytics here.
      </p>
    </div>
  )
}

export function AnalyticsPage() {
  const { activeStudent, settings } = useStudent()

  if (!activeStudent) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <BarChart2 className="mb-3 h-10 w-10 text-purple-400/60" />
        <p className="text-lg font-semibold text-white">No student selected</p>
      </div>
    )
  }

  const summary = computeAcademicSummary(
    activeStudent,
    settings?.gradingRules,
  )

  const subjects = activeStudent.subjects || []

  const enrichedSubjects = subjects.map((subject) => ({
    ...subject,
    ...getSubjectTotals(subject, settings?.gradingRules),
  }))

  const sortedByScore = [...enrichedSubjects].sort(
    (a, b) => b.percentage - a.percentage,
  )

  const topSubject = sortedByScore[0]
  const focusSubject = sortedByScore[sortedByScore.length - 1]

  // Only semesters with actual SGPA data are used for growth calculations.
  const recordedSemesters = summary.semesters.filter(
    (sem) => sem.source !== 'none',
  )

  const firstSem = recordedSemesters[0]?.sgpa ?? 0
  const lastSem =
    recordedSemesters[recordedSemesters.length - 1]?.sgpa ?? 0

  const gpaDelta =
    recordedSemesters.length >= 2
      ? (lastSem - firstSem).toFixed(2)
      : null

  // Category averages (Core / Elective / Lab)
  const categoryStats = ['Core', 'Elective', 'Lab'].map((category) => {
    const items = enrichedSubjects.filter(
      (s) => s.category === category,
    )

    const avgScore = items.length
      ? (
          items.reduce((acc, s) => acc + s.percentage, 0) /
          items.length
        ).toFixed(1)
      : '0.0'

    const avgAttendance = items.length
      ? (
          items.reduce((acc, s) => acc + s.attendancePercentage, 0) /
          items.length
        ).toFixed(1)
      : '0.0'

    return { category, count: items.length, avgScore, avgAttendance }
  })

  const radarData = enrichedSubjects.map((s) => ({
    subject: s.code,
    Score: s.percentage,
    Attendance: s.attendancePercentage,
  }))

  const dualTrendData = recordedSemesters.map((sem) => ({
    label: sem.label,
    'SGPA (×10)': Number((sem.sgpa * 10).toFixed(1)),
    'Attendance %': sem.attendanceRate,
  }))

  if (subjects.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Performance Analytics"
          description="Deep insights into subject mastery, score-to-attendance correlation, and growth momentum."
        />
        <EmptyState />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance Analytics"
        description="Deep insights into subject mastery, score-to-attendance correlation, and growth momentum."
      />

      {/* Key Analytical Highlights */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-purple-300">
              Strongest Subject
            </span>
            <Award className="h-4 w-4 text-purple-400" />
          </div>

          <p className="font-display mt-2 text-lg font-bold text-white">
            {topSubject?.name || '—'}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {topSubject
              ? `${topSubject.code} • ${topSubject.percentage}% score`
              : 'No subject data yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-blue-300">
              GPA Momentum
            </span>
            <TrendingUp className="h-4 w-4 text-blue-400" />
          </div>

          <p className="font-display mt-2 text-lg font-bold text-white">
            {gpaDelta === null
              ? 'Not enough data'
              : `${Number(gpaDelta) >= 0 ? '+' : ''}${gpaDelta} SGPA Growth`}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {recordedSemesters.length >= 2
              ? `From ${recordedSemesters[0].label} (${firstSem.toFixed(2)}) → ${recordedSemesters[recordedSemesters.length - 1].label} (${lastSem.toFixed(2)})`
              : 'Add results for at least 2 semesters to calculate growth.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-amber-300">
              Focus Opportunity
            </span>
            <AlertCircle className="h-4 w-4 text-amber-400" />
          </div>

          <p className="font-display mt-2 text-lg font-bold text-white">
            {focusSubject?.name || '—'}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {focusSubject
              ? `${focusSubject.code} • ${focusSubject.percentage}% score • ${focusSubject.attendancePercentage}% attendance`
              : 'No subject data yet'}
          </p>
        </div>
      </section>

      {/* Radar & Dual Trend Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
          <h2 className="font-display text-lg font-semibold text-white">
            Score vs Attendance Radar
          </h2>

          <p className="mb-4 text-xs text-slate-400">
            Comparing subject percentages across marks and attendance
          </p>

          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                />
                <PolarRadiusAxis
                  domain={[0, 100]}
                  tick={{ fill: '#64748b', fontSize: 10 }}
                />
                <Tooltip content={<AnalyticsTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />

                <Radar
                  name="Marks %"
                  dataKey="Score"
                  stroke="#a855f7"
                  fill="#a855f7"
                  fillOpacity={0.35}
                />

                <Radar
                  name="Attendance %"
                  dataKey="Attendance"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
          <h2 className="font-display text-lg font-semibold text-white">
            SGPA Index vs Attendance Trend
          </h2>

          <p className="mb-4 text-xs text-slate-400">
            SGPA scaled ×10 (out of 100) alongside semester attendance %
          </p>

          {dualTrendData.length < 2 ? (
            <div className="flex h-[300px] items-center justify-center text-sm text-slate-400">
              Add data for at least 2 semesters to see the trend chart.
            </div>
          ) : (
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={dualTrendData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1e293b"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    domain={[0, 100]}
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip content={<AnalyticsTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />

                  <Line
                    type="monotone"
                    dataKey="SGPA (×10)"
                    stroke="#a855f7"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />

                  <Line
                    type="monotone"
                    dataKey="Attendance %"
                    stroke="#38bdf8"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Category Breakdown */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 p-5 shadow-lg">
        <div className="mb-4 flex items-center gap-2">
          <Zap className="h-4 w-4 text-purple-400" />
          <h2 className="font-display text-lg font-semibold text-white">
            Performance by Course Category
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {categoryStats.map((cat) => (
            <div
              key={cat.category}
              className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">
                  {cat.category} Courses
                </span>
                <Badge variant="blue">{cat.count} subjects</Badge>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-400">Avg Marks</p>
                  <p className="font-display mt-0.5 text-xl font-bold text-purple-300">
                    {cat.avgScore}%
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">Avg Attendance</p>
                  <p className="font-display mt-0.5 text-xl font-bold text-blue-300">
                    {cat.avgAttendance}%
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
