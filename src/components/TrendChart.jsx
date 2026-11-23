import { useId } from 'react'
import { shortDate } from '../lib/scale.js'

// График индекса по неделям. Линия окрашена тепловым градиентом по высоте.
// Скрытые недели — разрыв линии и метка тумана.
export default function TrendChart({ points, height = 190, valueKey = 'burnout_index', visibleKey = 'is_visible', label = 'Индекс выгорания' }) {
  const uid = useId().replace(/:/g, '')
  const W = typeof window !== 'undefined' && window.innerWidth < 600 ? 400 : 640, H = height, pl = 34, pr = 14, pt = 16, pb = 30
  const n = points.length
  const x = (i) => pl + (n <= 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (n - 1))
  const y = (v) => pt + (1 - v / 100) * (H - pt - pb)

  // разбиваем на непрерывные отрезки видимых точек
  const segments = []
  let cur = []
  points.forEach((p, i) => {
    if (p[visibleKey] && p[valueKey] != null) cur.push([x(i), y(p[valueKey]), p])
    else if (cur.length) { segments.push(cur); cur = [] }
  })
  if (cur.length) segments.push(cur)

  const line = (seg) => seg.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ')
  const area = (seg) => `${line(seg)} L${seg[seg.length - 1][0]},${y(0)} L${seg[0][0]},${y(0)} Z`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="trend" role="img" aria-label={label}>
      <defs>
        <linearGradient id={`tg-${uid}`} x1="0" y1={y(100)} x2="0" y2={y(0)} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#be1e4b" />
          <stop offset="20%" stopColor="#e63946" />
          <stop offset="38%" stopColor="#f4845f" />
          <stop offset="58%" stopColor="#e9c46a" />
          <stop offset="78%" stopColor="#3f8f8b" />
          <stop offset="100%" stopColor="#465caa" />
        </linearGradient>
        <linearGradient id={`ta-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(244,132,95,0.22)" />
          <stop offset="100%" stopColor="rgba(244,132,95,0)" />
        </linearGradient>
      </defs>

      {[0, 35, 60, 100].map((v) => (
        <g key={v}>
          <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)}
            stroke={v === 60 ? 'rgba(230,57,70,0.45)' : 'rgba(243,236,228,0.07)'}
            strokeDasharray={v === 60 ? '4 5' : undefined} />
          <text x={pl - 8} y={y(v) + 4} className="axis" textAnchor="end">{v}</text>
        </g>
      ))}
      <text x={W - pr} y={y(60) - 6} className="axis axis-risk" textAnchor="end">зона риска</text>

      {points.map((p, i) => (
        <g key={i}>
          {!(p[visibleKey] && p[valueKey] != null) && (
            <g className="fog-mark">
              <rect x={x(i) - 9} y={pt} width="18" height={H - pt - pb} rx="9" fill="rgba(243,236,228,0.04)" />
              <circle cx={x(i)} cy={y(8)} r="2.5" fill="rgba(243,236,228,0.35)" />
            </g>
          )}
          {(n <= 10 || i % 2 === 0 || i === n - 1) && (
            <text x={x(i)} y={H - 9} className="axis" textAnchor="middle">{shortDate(p.week_start)}</text>
          )}
        </g>
      ))}

      {segments.map((seg, k) => (
        <g key={k}>
          {seg.length > 1 && <path d={area(seg)} fill={`url(#ta-${uid})`} />}
          {seg.length > 1 && <path d={line(seg)} fill="none" stroke={`url(#tg-${uid})`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="trend-line" />}
          {seg.map(([px, py, p], j) => (
            <g key={j}>
              <circle cx={px} cy={py} r="5.5" fill="#0e0c0b" stroke={`url(#tg-${uid})`} strokeWidth="2.5" />
              <text x={px} y={py - 11} className="pt-label" textAnchor="middle">{p[valueKey]}</text>
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}
