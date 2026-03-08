export function ProgressBar({ percent, label, sublabel }) {
  const gradient =
    percent >= 90 ? 'from-red-500 to-red-400' :
    percent >= 70 ? 'from-orange-500 to-yellow-400' :
    'from-blue-600 to-blue-400'

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-white/60">
        <span>{label}</span>
        <span className="font-mono">{sublabel ?? `${percent}%`}</span>
      </div>
      <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-700`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
    </div>
  )
}
