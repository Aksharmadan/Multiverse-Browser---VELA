import { useEffect, useRef, useState } from 'react'

/**
 * Cockpit instrumentation primitives — circular dials, a live sparkline, and
 * a radar-sweep empty state. All pure SVG/CSS, no per-frame React.
 */

export function Dial({
  label,
  value,
  max,
  accent
}: {
  readonly label: string
  readonly value: number
  readonly max: number
  readonly accent: string
}): React.JSX.Element {
  const r = 15
  const circumference = 2 * Math.PI * r
  const pct = max > 0 ? Math.min(1, value / max) : 0
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative h-12 w-12">
        <svg viewBox="0 0 40 40" className="h-full w-full -rotate-90">
          <circle cx="20" cy="20" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
          <circle
            cx="20"
            cy="20"
            r={r}
            fill="none"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - pct)}
            style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.22,1,0.36,1)' }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[13px] tabular-nums text-vela-white">
          {value}
        </span>
      </div>
      <span className="text-[8px] uppercase tracking-[0.16em] text-vela-mist/60">{label}</span>
    </div>
  )
}

/** Rolling sample buffer of a scalar (e.g. tab count) for the sparkline. */
export function useActivitySeries(value: number, samples = 32): readonly number[] {
  const [series, setSeries] = useState<number[]>(() => Array(samples).fill(value))
  const valueRef = useRef(value)
  valueRef.current = value
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeries((prev) => [...prev.slice(1), valueRef.current])
    }, 1500)
    return () => window.clearInterval(timer)
  }, [])
  return series
}

export function Sparkline({
  data,
  accent
}: {
  readonly data: readonly number[]
  readonly accent: string
}): React.JSX.Element {
  const max = Math.max(1, ...data)
  const w = 100
  const h = 28
  const step = data.length > 1 ? w / (data.length - 1) : w
  const points = data.map((v, i) => `${i * step},${h - (v / max) * (h - 4) - 2}`).join(' ')
  const area = `0,${h} ${points} ${w},${h}`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-7 w-full" aria-hidden="true">
      <polygon points={area} fill={accent} opacity={0.12} />
      <polyline points={points} fill="none" stroke={accent} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function RadarEmpty({ label }: { readonly label: string }): React.JSX.Element {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5" role="status">
      <div className="relative h-40 w-40">
        {[0.4, 0.7, 1].map((ring) => (
          <span
            key={ring}
            className="absolute rounded-full border border-vela-amber/15"
            style={{
              inset: `${(1 - ring) * 50}%`
            }}
            aria-hidden="true"
          />
        ))}
        <span className="absolute left-1/2 top-0 h-1/2 w-px -translate-x-1/2 bg-vela-amber/15" aria-hidden="true" />
        <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-vela-amber/15" aria-hidden="true" />
        <span className="vela-radar-sweep absolute inset-0 rounded-full" aria-hidden="true" />
        <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-vela-amber" aria-hidden="true" />
      </div>
      <p className="font-mono text-[11px] tracking-wide text-vela-mist/60">{label}</p>
    </div>
  )
}
