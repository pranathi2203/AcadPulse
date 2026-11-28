import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts'
import { getSubjectTotals } from '../../utils/academicCalculations'

function AttendanceTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0f172a]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md">
      <p className="text-xs font-semibold text-white">{item.fullName}</p>
      <p className="mt-1 text-xs text-blue-300">
        Attendance: <span className="font-bold text-white">{item.attendance}%</span>
      </p>
      <p className="text-[11px] text-slate-400">
        {item.attended} / {item.total} classes attended
      </p>
    </div>
  )
}

export function AttendanceOverviewChart({ subjects, threshold = 75, height = 280 }) {
  const chartData = subjects.map((subject) => {
    const { attendancePercentage } = getSubjectTotals(subject)
    return {
      code: subject.code,
      fullName: subject.name,
      attendance: attendancePercentage,
      attended: subject.attendedClasses,
      total: subject.totalClasses,
    }
  })

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis
            dataKey="code"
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
          <Tooltip content={<AttendanceTooltip />} cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} />
          <ReferenceLine
            y={threshold}
            stroke="#f43f5e"
            strokeDasharray="4 4"
            strokeOpacity={0.75}
          />
          <Bar dataKey="attendance" radius={[8, 8, 0, 0]} maxBarSize={42}>
            {chartData.map((entry) => (
              <Cell
                key={entry.code}
                fill={
                  entry.attendance >= 85
                    ? '#6366f1'
                    : entry.attendance >= threshold
                      ? '#3b82f6'
                      : '#f43f5e'
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
