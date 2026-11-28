export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accent = 'purple',
  compact = false,
}) {
  const accentStyles = {
    purple: {
      iconBg: 'from-purple-500/20 to-indigo-500/20 border-purple-500/30 text-purple-300',
      glow: 'hover:border-purple-500/40 hover:shadow-purple-500/10',
    },
    blue: {
      iconBg: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-300',
      glow: 'hover:border-blue-500/40 hover:shadow-blue-500/10',
    },
    indigo: {
      iconBg: 'from-indigo-500/20 to-violet-500/20 border-indigo-500/30 text-indigo-300',
      glow: 'hover:border-indigo-500/40 hover:shadow-indigo-500/10',
    },
    emerald: {
      iconBg: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-300',
      glow: 'hover:border-emerald-500/40 hover:shadow-emerald-500/10',
    },
  }

  const style = accentStyles[accent] || accentStyles.purple

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0d1424]/90 ${
        compact ? 'p-4' : 'p-5'
      } shadow-lg shadow-black/20 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 ${style.glow}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">{title}</p>
          <p className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {value}
          </p>
        </div>

        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br transition-transform duration-200 group-hover:scale-105 ${style.iconBg}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-4 flex items-center justify-between gap-2 text-xs">
          {subtitle && <span className="text-slate-400">{subtitle}</span>}
          {trend && (
            <span className="rounded-full bg-slate-800/90 px-2 py-0.5 font-medium text-slate-200">
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
