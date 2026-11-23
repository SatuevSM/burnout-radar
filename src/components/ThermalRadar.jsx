import { useId } from 'react'
import { thermal, shortDate, K_ANON } from '../lib/scale.js'

// Тепловой радар: каждое кольцо — неделя. Внешнее кольцо — текущая неделя,
// к центру — прошлые. Цвет кольца — индекс выгорания команды.
// Недели, где ответили меньше K человек, закрыты «туманом анонимности».
export default function ThermalRadar({ weeks = [], selected, onSelect, size = 380, center, compact = false }) {
  const uid = useId().replace(/:/g, '')
  const c = 200
  const R = 176
  const r0 = 52
  const n = Math.max(weeks.length, 1)
  const step = (R - r0) / n
  const gap = Math.min(5, step * 0.22)

  const latest = [...weeks].reverse().find((w) => w.is_visible)
  const current = weeks[weeks.length - 1]

  return (
    <svg
      className="radar"
      viewBox="0 0 400 400"
      width="100%"
      style={{ maxWidth: size }}
      role="img"
      aria-label="Тепловой радар команды по неделям"
    >
      <defs>
        <pattern id={`fog-${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="rgba(255,255,255,0.025)" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(243,236,228,0.16)" strokeWidth="2" />
        </pattern>
        <radialGradient id={`glow-${uid}`}>
          <stop offset="0%" stopColor={latest ? thermal(latest.burnout_index, 0.35) : 'rgba(255,255,255,0.06)'} />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
        <linearGradient id={`sweep-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,236,210,0)" />
          <stop offset="100%" stopColor="rgba(255,236,210,0.22)" />
        </linearGradient>
      </defs>

      <circle cx={c} cy={c} r={R + 18} fill={`url(#glow-${uid})`} />

      {/* шкала по кругу */}
      <g className="radar-ticks">
        {Array.from({ length: 72 }).map((_, i) => {
          const a = (i / 72) * Math.PI * 2
          const long = i % 6 === 0
          const r1 = R + 8
          const r2 = R + (long ? 16 : 11)
          return (
            <line key={i}
              x1={c + Math.cos(a) * r1} y1={c + Math.sin(a) * r1}
              x2={c + Math.cos(a) * r2} y2={c + Math.sin(a) * r2}
              stroke={long ? 'rgba(243,236,228,0.35)' : 'rgba(243,236,228,0.12)'} strokeWidth={long ? 1.4 : 1} />
          )
        })}
        <line x1={c - R - 4} y1={c} x2={c + R + 4} y2={c} stroke="rgba(243,236,228,0.07)" />
        <line x1={c} y1={c - R - 4} x2={c} y2={c + R + 4} stroke="rgba(243,236,228,0.07)" />
      </g>

      {/* кольца-недели */}
      {weeks.map((w, i) => {
        const r = r0 + step * (i + 0.5)
        const sw = step - gap
        const isSel = selected === w.week_start
        const visible = w.is_visible
        const circ = 2 * Math.PI * r
        return (
          <g key={w.week_start}
            className={`ring ${isSel ? 'is-selected' : ''} ${visible ? '' : 'is-fog'}`}
            style={{ '--d': `${i * 70}ms`, '--circ': circ }}
            onClick={() => onSelect && onSelect(w.week_start)}
            onMouseEnter={() => !compact && onSelect && onSelect(w.week_start)}
          >
            <circle cx={c} cy={c} r={r} fill="none"
              stroke={visible ? thermal(w.burnout_index) : `url(#fog-${uid})`}
              strokeWidth={sw}
              strokeDasharray={circ}
              className="ring-arc"
              transform={`rotate(-90 ${c} ${c})`} />
            {!visible && (
              <circle cx={c} cy={c} r={r} fill="none" stroke="rgba(243,236,228,0.10)" strokeWidth="1"
                strokeDasharray="2 6" transform={`rotate(-90 ${c} ${c})`} />
            )}
            {/* невидимая широкая зона для удобного нажатия пальцем */}
            <circle cx={c} cy={c} r={r} fill="none" stroke="transparent" strokeWidth={step} style={{ cursor: 'pointer' }} />
          </g>
        )
      })}

      {/* подписи недель вдоль вертикали */}
      {!compact && weeks.map((w, i) => {
        const isSel = selected === w.week_start
        if (!(i === n - 1 || i === 0 || isSel)) return null
        const r = r0 + step * (i + 0.5)
        return (
          <text key={'t' + w.week_start} x={c + 4} y={c - r + 3.5} className="ring-label">
            {i === n - 1 ? 'сейчас' : shortDate(w.week_start)}
          </text>
        )
      })}

      {/* вращающийся луч радара */}
      <g className="sweep" style={{ transformOrigin: `${c}px ${c}px` }}>
        <path d={`M ${c} ${c} L ${c + R} ${c} A ${R} ${R} 0 0 0 ${c + R * Math.cos(-0.7)} ${c + R * Math.sin(-0.7)} Z`}
          fill={`url(#sweep-${uid})`} />
        <line x1={c} y1={c} x2={c + R} y2={c} stroke="rgba(255,236,210,0.55)" strokeWidth="1.2" />
      </g>

      {/* центр */}
      <circle cx={c} cy={c} r={r0 - 8} fill="#0e0c0b" stroke="rgba(243,236,228,0.12)" />
      {center ?? (
        current && current.is_visible ? (
          <>
            <text x={c} y={c + 9} className="radar-center-num" fill={thermal(current.burnout_index)}>{current.burnout_index}</text>
            <text x={c} y={c + 25} className="radar-center-cap">индекс</text>
          </>
        ) : (
          <>
            <g transform={`translate(${c - 9} ${c - 20})`} className="lock">
              <rect x="1" y="8" width="16" height="12" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M5 8 V5.5 a4 4 0 0 1 8 0 V8" fill="none" stroke="currentColor" strokeWidth="1.8" />
            </g>
            <text x={c} y={c + 16} className="radar-center-cap">
              {current ? `${Math.min(current.respondents, K_ANON)}/${K_ANON}` : '—'}
            </text>
          </>
        )
      )}
    </svg>
  )
}
